package com.ecoinvest.soa.snapshot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.core.io.DefaultResourceLoader;

class SnapshotSeedInitializerTest {
    private static final Instant NOW = Instant.parse("2026-11-29T12:00:00Z");

    @TempDir
    Path temporaryDirectory;

    @Test
    void importsValidatedSeedsOnlyWhenTheSnapshotIsMissing() throws Exception {
        Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
        SnapshotProperties properties = new SnapshotProperties(temporaryDirectory.resolve("lkg"),
                16L * 1024 * 1024, Duration.ofHours(24), Duration.ofDays(90),
                Duration.ofDays(7), Duration.ofDays(365));
        SnapshotValidator validator = new SnapshotValidator();
        ObjectMapper mapper = new ObjectMapper().registerModule(new JavaTimeModule());

        try (SnapshotRepository repository = new JsonFileSnapshotRepository(properties, validator, clock)) {
            SnapshotSeedInitializer initializer = new SnapshotSeedInitializer(repository, validator,
                    properties, new DefaultResourceLoader(), mapper, clock);
            var args = new DefaultApplicationArguments(new String[0]);

            initializer.run(args);

            var projects = assertSeed(repository, validator, clock, SnapshotKey.proyectos(), 2567);
            var consultants = assertSeed(repository, validator, clock, SnapshotKey.consultoras(), 15147);
            var bcrp = assertSeed(repository, validator, clock, SnapshotKey.bcrp("PM04974AA", 2017), 1);

            initializer.run(args);

            assertEquals(projects, repository.read(SnapshotKey.proyectos()).snapshot().capturedAt());
            assertEquals(consultants, repository.read(SnapshotKey.consultoras()).snapshot().capturedAt());
            assertEquals(bcrp, repository.read(SnapshotKey.bcrp("PM04974AA", 2017)).snapshot().capturedAt());
        }
    }

    private static Instant assertSeed(SnapshotRepository repository, SnapshotValidator validator,
            Clock clock, SnapshotKey key, int expectedRecords) {
        SnapshotRepository.ReadResult result = repository.read(key);
        assertEquals(SnapshotRepository.ReadStatus.AVAILABLE, result.status());
        assertNotNull(result.snapshot());
        assertEquals(expectedRecords, result.snapshot().recordCount());
        assertEquals("NO_VERIFICADA", result.snapshot().coverage());
        assertTrue(validator.valid(result.snapshot(), key, clock.instant()));
        assertTrue(result.stale(), "Los datos iniciales superan stale-after y deben anunciar antigüedad");
        return result.snapshot().capturedAt();
    }
}
