# Imagem do backend (Spring Boot). Usada pelo docker-compose.yml da raiz.
# Duas etapas: a primeira compila com o JDK completo; a segunda só roda o .jar,
# com uma imagem menor (JRE) e sem o código-fonte nem o Maven.

# ---------- 1. Compilação ----------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Primeiro só o que define as dependências: enquanto o pom.xml não mudar, o Docker
# reaproveita esta camada e não baixa tudo de novo a cada build.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline

COPY src/ src/
# -DskipTests: os testes sobem o contexto contra um PostgreSQL, que não existe aqui.
# Rode ./mvnw test na sua máquina antes de publicar.
RUN ./mvnw -q -B package -DskipTests

# ---------- 2. Execução ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

# Usuário sem privilégios: se alguém explorar uma falha da aplicação, não vira root
# no container. A pasta dos relatórios já nasce com o dono certo.
RUN useradd --system --create-home imt \
    && mkdir -p /dados/relatorios \
    && chown -R imt:imt /dados

COPY --from=build /app/target/*.jar app.jar
USER imt

EXPOSE 8080
# user.timezone: o backend usa LocalDate.now() para "hoje" (hospedagens, reuniões).
# Sem isto, o container usaria UTC e, depois das 21h, o "hoje" já seria amanhã.
ENTRYPOINT ["java", "-Duser.timezone=America/Sao_Paulo", "-jar", "app.jar"]
