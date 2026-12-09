FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml ./
RUN mvn -B -ntp dependency:go-offline
COPY src ./src
RUN mvn -B -ntp package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/target/unigest-service.jar ./unigest-service.jar
USER 10001
# Límite de memoria: en el EC2 conviven 6 backends Java
ENV JAVA_OPTS="-Xms256m -Xmx512m -XX:+UseSerialGC -XX:MaxMetaspaceSize=160m"
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=4s --start-period=90s --retries=10 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/api/status || exit 1
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/unigest-service.jar"]
