package com.ecoinvest.soa.snapshot;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Component;

/** Carga semillas verificadas solo cuando la clave todavía no tiene un snapshot local. */
@Component
@ConditionalOnProperty(name = "ecoinvest.snapshots.enabled", havingValue = "true")
public final class SnapshotSeedInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(SnapshotSeedInitializer.class);
    private static final List<Seed> SEEDS = List.of(
            new Seed(SnapshotKey.proyectos(), "classpath:snapshot-seed/senace/cartera-proyectos.json"),
            new Seed(SnapshotKey.consultoras(), "classpath:snapshot-seed/senace/consultoras-ambientales.json"),
            new Seed(SnapshotKey.bcrp("PM04974AA", 2017), "classpath:snapshot-seed/bcrp/PM04974AA/2017.json"));

    private final SnapshotRepository repository;
    private final SnapshotValidator validator;
    private final SnapshotProperties properties;
    private final ResourceLoader resources;
    private final ObjectMapper mapper;
    private final Clock clock;

    public SnapshotSeedInitializer(SnapshotRepository repository, SnapshotValidator validator,
            SnapshotProperties properties, ResourceLoader resources, ObjectMapper mapper,
            @org.springframework.beans.factory.annotation.Qualifier("snapshotClock") Clock clock) {
        this.repository = repository;
        this.validator = validator;
        this.properties = properties;
        this.resources = resources;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        for (Seed seed : SEEDS) importIfMissing(seed);
    }

    private void importIfMissing(Seed seed) {
        SnapshotRepository.ReadResult existing = repository.read(seed.key());
        if (existing == null || existing.status() != SnapshotRepository.ReadStatus.MISSING) return;

        try (var input = resources.getResource(seed.location()).getInputStream()) {
            SnapshotEnvelope envelope = mapper.readValue(input, SnapshotEnvelope.class);
            var now = clock.instant();
            if (!validator.valid(envelope, seed.key(), now)) {
                log.warn("LKG seed rejected: source={} resource={} reason=INVALID", seed.key().source(), seed.key().resource());
                return;
            }
            Duration age = Duration.between(envelope.capturedAt(), now);
            if (age.isNegative() || age.compareTo(properties.maxAge(seed.key())) > 0) {
                log.warn("LKG seed rejected: source={} resource={} reason=EXPIRED", seed.key().source(), seed.key().resource());
                return;
            }
            SnapshotRepository.WriteStatus result = repository.save(seed.key(), envelope.payload(),
                    envelope.bodyComplete(), envelope.requestStartedAt(), envelope.capturedAt());
            if (result == SnapshotRepository.WriteStatus.SAVED) {
                log.info("LKG seed loaded: source={} resource={} records={} capturedAt={}",
                        seed.key().source(), seed.key().resource(), envelope.recordCount(), envelope.capturedAt());
            } else {
                log.warn("LKG seed not loaded: source={} resource={} status={}",
                        seed.key().source(), seed.key().resource(), result);
            }
        } catch (IOException | RuntimeException failure) {
            // No se registran mensajes de excepción ni contenido del snapshot.
            log.warn("LKG seed unavailable: source={} resource={} reason=READ_OR_PARSE_ERROR",
                    seed.key().source(), seed.key().resource());
        }
    }

    private record Seed(SnapshotKey key, String location) { }
}
