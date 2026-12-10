FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Tracet.Domain/Tracet.Domain.csproj Tracet.Domain/
COPY Tracet.Application/Tracet.Application.csproj Tracet.Application/
COPY Tracet.Infrastructure/Tracet.Infrastructure.csproj Tracet.Infrastructure/
COPY Tracet.Api/Tracet.Api.csproj Tracet.Api/
RUN dotnet restore Tracet.Api/Tracet.Api.csproj
COPY Tracet.Domain/ Tracet.Domain/
COPY Tracet.Application/ Tracet.Application/
COPY Tracet.Infrastructure/ Tracet.Infrastructure/
COPY Tracet.Api/ Tracet.Api/
RUN dotnet publish Tracet.Api/Tracet.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app/api
COPY --from=build /app .
# The database and the Firebase key live in /app/data, which should be a mounted volume.
RUN mkdir -p /app/data && chown app /app/data
USER app
ENV ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_URLS=http://0.0.0.0:8080
EXPOSE 8080
VOLUME /app/data
ENTRYPOINT ["dotnet", "Tracet.Api.dll"]
