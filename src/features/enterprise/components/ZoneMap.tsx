import { useTranslation } from "react-i18next";
import ErrorState from "../../../shared/components/ErrorState";
import { POLLING_INTERVAL } from "../../../shared/constants/appConstants";
import { useCallback, useState } from "react";
import usePolling from "../../../shared/hooks/usePolling";
import {
  GoogleMap,
  Marker,
  InfoWindow,
  useJsApiLoader,
} from "@react-google-maps/api";

import API from "../../../services/http";

import useApi from "../../../shared/hooks/useApi";

interface ZoneMapData {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  totalUsers: number;
  consumption: number;
  criticalAlerts: number;
}

const center = {
  lat: 13.1,
  lng: 74.85,
};

export default function ZoneMap() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<ZoneMapData | null>(null);

  const zones = useApi(
    useCallback(() => API.get<ZoneMapData[]>("/analytics/zone-map"), []),
  );
  usePolling(zones.refetch, POLLING_INTERVAL.SUMMARY, !zones.refreshing);
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? "";

  const { isLoaded, loadError } = useJsApiLoader({
    id: "mdms-google-map",
    googleMapsApiKey: key,
  });

  if (!key) return <p>{t("Google Maps API key is missing.")}</p>;

  if (loadError) return <p>{t("Unable to load Google Maps.")}</p>;

  if (!isLoaded || zones.loading) return <p>{t("Loading map...")}</p>;

  if (zones.error && !zones.data) return <ErrorState message={zones.error} onRetry={zones.refetch} />;

  return (
    <>
    {zones.error && <ErrorState message={zones.error} onRetry={zones.refetch} stale />}
    <GoogleMap
      mapContainerClassName="enterprise-zone-map"
      center={center}
      zoom={9}
    >
      {(zones.data ?? []).map((zone) => (
        <Marker
          key={zone.id}
          position={{
            lat: zone.latitude,
            lng: zone.longitude,
          }}
          title={zone.name}
          onClick={() => setSelected(zone)}
          onMouseOver={() => setSelected(zone)}
        />
      ))}

      {selected && (
        <InfoWindow
          position={{
            lat: selected.latitude,
            lng: selected.longitude,
          }}
          onCloseClick={() => setSelected(null)}
        >
          <div style={{ color: "#111" }}>
            <h3>{selected.name}</h3>

            <p>{t("Users:")}{" "}{selected.totalUsers}</p>

            <p>{t("Consumption:")}{" "}{selected.consumption.toFixed(2)} kWh</p>

            <p>{t("Critical Alerts:")}{" "}{selected.criticalAlerts}</p>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
    </>
  );
}
