package com.ecoinvest.soa.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Path;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.annotation.Configuration;

/** Carga los YAML reales sin escaneo de componentes, autoconfiguracion, sockets o SQLite. */
class LocalDefaultsConfigurationTest {
    @Configuration(proxyBeanMethods = false)
    static class OnlyConfigurationData { }

    private String[] arguments(String active) {
        return new String[] {"--spring.profiles.active=" + active,
                "--spring.config.location=classpath:/application.yml", "--spring.config.additional-location=",
                "--spring.config.import=", "--spring.profiles.include=", "--spring.main.banner-mode=off"};
    }

    @Test
    void noExplicitProfileLoadsLocalLkgWithoutDependingOnWorkingDirectory() {
        try (var context = new SpringApplicationBuilder(OnlyConfigurationData.class)
                .web(WebApplicationType.NONE).run(arguments(""))) {
            var env = context.getEnvironment();
            assertThat(env.getDefaultProfiles()).contains("local-auth");
            assertThat(env.getPropertySources().stream()
                    .anyMatch(source -> source.getName().contains("application-local-auth.yml"))).isTrue();
            assertThat(env.getProperty("ecoinvest.snapshots.enabled", Boolean.class)).isTrue();
            assertThat(env.getProperty("ecoinvest.snapshots.senace-stale-after")).isEqualTo("PT24H");
            assertThat(env.getProperty("ecoinvest.snapshots.senace-max-age")).isEqualTo("P90D");
            assertThat(env.getProperty("ecoinvest.snapshots.bcrp-stale-after")).isEqualTo("P7D");
            assertThat(env.getProperty("ecoinvest.snapshots.bcrp-max-age")).isEqualTo("P365D");
            var directory = Path.of(env.getProperty("ecoinvest.snapshots.directory"));
            var expected = env.getProperty("ECOINVEST_SNAPSHOT_DIR");
            assertThat(directory).isEqualTo(expected == null
                    ? Path.of(System.getProperty("user.home"), ".ecoinvest", "local", "snapshots")
                    : Path.of(expected));
            assertThat(directory.isAbsolute()).isTrue();
            assertThat(context.getBeansOfType(DataSource.class)).isEmpty();
        }
    }

    @Test
    void explicitRenderProfileDoesNotLoadLocalLkgDefaults() {
        try (var context = new SpringApplicationBuilder(OnlyConfigurationData.class)
                .web(WebApplicationType.NONE).run(arguments("render"))) {
            var env = context.getEnvironment();
            assertThat(env.getActiveProfiles()).containsExactly("render");
            assertThat(env.getPropertySources().stream()
                    .anyMatch(source -> source.getName().contains("application-local-auth.yml"))).isFalse();
            assertThat(env.getProperty("ecoinvest.snapshots.enabled", Boolean.class)).isFalse();
            assertThat(context.getBeansOfType(DataSource.class)).isEmpty();
        }
    }
}
