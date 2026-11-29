# Reversi

An online Reversi game built with Kotlin and Vert.x.

Originally a university final project, later redesigned and extended.

## Features

- Online multiplayer
- Single-player with three difficulty levels
- Light and dark themes
- Mobile-friendly interface

## Run locally

```sh
./mvnw clean compile exec:java
```

Open [localhost:8888](http://localhost:8888/).

## Lint

ktlint for Kotlin, ESLint and Prettier for JavaScript, CSS and HTML:

```sh
uvx pre-commit run --all-files
```

ktlint runs through Maven, so Java 17 has to be on the `PATH`. It also runs in `./mvnw verify`.

## Authors

- Yusuf Abrorov — original development
- Natalya Inichkina — original development, redesign and new features
