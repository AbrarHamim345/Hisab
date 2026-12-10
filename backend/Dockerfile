# syntax=docker/dockerfile:1

# ---- Stage 1: Build executable Spring Boot JAR using Maven Wrapper ----
FROM eclipse-temurin:21-jdk-alpine AS build

WORKDIR /app

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./

# Normalize potential CRLF line endings on Windows checkouts and download dependencies
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw \
    && ./mvnw -B dependency:go-offline

COPY src/ src/
RUN ./mvnw -B clean package -DskipTests \
    && find target -maxdepth 1 -type f -name '*.jar' -exec cp {} /app/app.jar \;

# ---- Stage 2: Minimal JRE runtime ----
FROM eclipse-temurin:21-jre-alpine AS runtime

WORKDIR /app

RUN addgroup -S hisab && adduser -S hisab -G hisab \
    && mkdir -p /app/data \
    && chown -R hisab:hisab /app

COPY --from=build --chown=hisab:hisab /app/app.jar /app/app.jar

USER hisab

ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "exec java -Dserver.port=${PORT:-8080} -jar /app/app.jar"]
