FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build

WORKDIR /src

COPY backend/MDMS.API/MDMS.API.csproj backend/MDMS.API/

RUN dotnet restore backend/MDMS.API/MDMS.API.csproj

COPY . .

RUN dotnet publish backend/MDMS.API/MDMS.API.csproj \
    -c Release \
    -o /app/publish \
    --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final

WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_ENVIRONMENT=Production
ENV ASPNETCORE_URLS=http://0.0.0.0:10000

EXPOSE 10000

ENTRYPOINT ["dotnet", "MDMS.API.dll"]