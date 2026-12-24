import java.util.Properties

plugins {
    id("com.android.application")
}

// The web book is the single source of truth: ../khulood is copied into the app's assets on every build.
val webSource = rootDir.resolve("../khulood")
val webAssets = layout.buildDirectory.dir("webassets")
val syncWeb by tasks.registering(Sync::class) {
    from(webSource) {
        exclude("**/*.apk", "**/.DS_Store", "sw.js")
    }
    into(webAssets.map { it.dir("www") })
}

// Release signing: keystore.properties (not in git) points to the upload key.
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "app.albushra.khulood"
    compileSdk = 36

    defaultConfig {
        applicationId = "app.albushra.khulood"
        minSdk = 24
        targetSdk = 36
        versionCode = 20100
        versionName = "2.1.0"
    }

    signingConfigs {
        if (keystoreProps.containsKey("storeFile")) {
            create("upload") {
                storeFile = rootProject.file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            isShrinkResources = false
            signingConfig = signingConfigs.findByName("upload")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    sourceSets["main"].assets.srcDir(webAssets)

    androidResources {
        // keep fonts, images and data uncompressed-friendly; webp/woff2 are already compressed
        noCompress += listOf("woff2", "webp")
    }

    bundle {
        language { enableSplit = false }
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = true
    }
}

tasks.named("preBuild") { dependsOn(syncWeb) }

dependencies {
    // align kotlin-stdlib-jdk7/jdk8 pulled in by AndroidX with the main stdlib
    implementation(platform("org.jetbrains.kotlin:kotlin-bom:1.8.22"))
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.activity:activity:1.9.3")
    implementation("androidx.core:core:1.13.1")
    implementation("androidx.core:core-splashscreen:1.0.1")
}
