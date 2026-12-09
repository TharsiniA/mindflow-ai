FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw
COPY src/ src/
RUN ./mvnw -B -DskipTests package && cp target/*.jar /app/application.jar

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN groupadd --system mindflow && useradd --system --gid mindflow mindflow
COPY --from=build /app/application.jar application.jar
USER mindflow
ENV SPRING_PROFILES_ACTIVE=prod
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/application.jar"]
