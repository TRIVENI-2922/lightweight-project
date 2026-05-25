import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { Device } from "../types";
import { Compass, Pin, AlertTriangle, BatteryCharging, Radio } from "lucide-react";

interface MapWidgetProps {
  devices: Device[];
  selectedDevice: Device | null;
  onSelectDevice: (device: Device) => void;
}

export default function MapWidget({ devices, selectedDevice, onSelectDevice }: MapWidgetProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});
  const geofenceCircleRef = useRef<L.Circle | null>(null);

  // Initialize leaflet css dynamically if load fails to make it completely robust
  useEffect(() => {
    const cssId = "leaflet-css-cdn";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
  }, []);

  // Set up Map instance
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Center broadly on India for multi-region view
    const initialMap = L.map(mapContainerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true
    }).setView([20.5937, 78.9629], 5);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(initialMap);

    mapInstanceRef.current = initialMap;

    // Draw Chennai Metro geofence circle
    // Center: 13.0827, 80.2707. Radius: 2000 meters
    const geofence = L.circle([13.0827, 80.2707], {
      color: "#f87171",
      fillColor: "#ef4444",
      fillOpacity: 0.12,
      radius: 2000,
      dashArray: "6, 6"
    }).addTo(initialMap);

    // Bind a popup explaining the geofence boundary
    geofence.bindPopup(
      `<div class="font-sans text-xs">
        <b class="text-rose-600 block font-semibold">Active Geofence Grid</b>
        <span class="text-slate-500 font-mono">Center: 13.0827, 80.2707</span><br/>
        <span>Secure container perimeter for Chennai Transit ESP32 Nodes. Out-of-bounds sends automated critical logs.</span>
       </div>`
    );

    geofenceCircleRef.current = geofence;

    // Clean up map
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Watch container element size changes using ResizeObserver
  useEffect(() => {
    if (!mapContainerRef.current || !mapInstanceRef.current) return;

    const resizeObserver = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    });

    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Update dynamic markers when telemetry changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Remove defunct markers
    Object.keys(markersRef.current).forEach(id => {
      if (!devices.some(d => d.deviceId === id)) {
        markersRef.current[id].remove();
        delete markersRef.current[id];
      }
    });

    // Add or update markers for devices
    devices.forEach(device => {
      // Validate latitude and longitude
      if (isNaN(device.lat) || isNaN(device.lng)) return;

      const position: [number, number] = [device.lat, device.lng];

      // Custom marker colors
      // emerald: active, amber: warning, red: error, slate: offline
      const markerColor = 
        device.status === 'active' ? '#10b981' : 
        device.status === 'warning' ? '#f59e0b' : 
        device.status === 'error' ? '#ef4444' : '#64748b';

      const customIcon = L.divIcon({
        className: "custom-leaflet-marker",
        iconSize: [40, 40],
        iconAnchor: [20, 40],
        popupAnchor: [0, -40],
        html: `
          <div style="position: relative; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;">
            <div style="position: absolute; bottom: 0; left: 14px; width: 12px; height: 12px; background-color: ${markerColor}; border: 2px solid white; border-radius: 50%; box-shadow: 0 4px 6px rgba(0,0,0,0.3); z-index: 1;"></div>
            <div style="width: 28px; height: 28px; background-color: #0f172a; border: 2px solid ${markerColor}; border-radius: 8px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.2);">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="${markerColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
                <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
                <line x1="6" y1="6" x2="6.01" y2="6"></line>
                <line x1="6" y1="18" x2="6.01" y2="18"></line>
              </svg>
            </div>
            ${device.status !== 'offline' ? `
              <div style="position: absolute; width: 34px; height: 34.5px; border-radius: 50%; border: 2.5px solid ${markerColor}; top: 0px; left: 0px; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite; opacity: 0.45;"></div>
            ` : ''}
          </div>
        `
      });

      const popupContent = `
        <div style="font-family: 'Inter', sans-serif; font-size: 11px; color: #e2e8f0; width: 230px; padding: 10px; line-height: 1.4;">
          <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #334155; padding-bottom: 6px; margin-bottom: 8px;">
            <span style="font-family: 'JetBrains Mono', monospace; font-weight: bold; color: #10b981; font-size: 12px; letter-spacing: 0.5px;">${device.deviceId}</span>
            <span style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 4px; font-family: 'JetBrains Mono', monospace; font-size: 9px; font-weight: bold; ${
              device.status !== 'offline' 
                ? 'background-color: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3);' 
                : 'background-color: rgba(148, 163, 184, 0.1); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.2);'
            }">
              <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background-color: ${device.status !== 'offline' ? '#10b981' : '#94a3b8'}; ${device.status !== 'offline' ? 'box-shadow: 0 0 6px #10b981;' : ''}"></span>
              ${device.status !== 'offline' ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>
          
          <div style="display: flex; flex-direction: column; gap: 6px;">
            <div>
              <span style="font-size: 8px; font-family: 'JetBrains Mono', monospace; color: #64748b; text-transform: uppercase; display: block; letter-spacing: 0.5px;">Station / Install Site</span>
              <span style="color: #f1f5f9; font-weight: 600; font-size: 11.5px;">${device.locationName}</span>
            </div>
            
            <div>
              <span style="font-size: 8px; font-family: 'JetBrains Mono', monospace; color: #64748b; text-transform: uppercase; display: block; letter-spacing: 0.5px;">Registry Name</span>
              <span style="color: #cbd5e1; font-weight: 500;">${device.name}</span>
            </div>

            <div style="display: grid; grid-template-cols: 1fr 1fr; border-top: 1px dashed #334155; padding-top: 7px; margin-top: 3px; font-family: 'JetBrains Mono', monospace; font-size: 9px; gap: 8px;">
              <div>
                <span style="color: #64748b; display: block; font-size: 8px;">REGISTERED</span>
                <span style="color: #94a3b8; font-weight: 600;">${new Date(device.registeredAt || (Date.now() - 172800000)).toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'})}</span>
              </div>
              <div>
                <span style="color: #64748b; display: block; font-size: 8px;">DYNAMIC STATUS</span>
                <span style="color: ${device.status === 'active' ? '#10b981' : device.status === 'offline' ? '#94a3b8' : '#f59e0b'}; font-weight: 700;">${device.status.toUpperCase()}</span>
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; background-color: rgba(15, 23, 42, 0.4); border: 1px solid #1e293b; padding: 4px 6px; border-radius: 4px; font-family: 'JetBrains Mono', monospace; font-size: 8px; color: #cbd5e1; margin-top: 4px;">
              <span>COORDS: ${device.lat?.toFixed(4)}, ${device.lng?.toFixed(4)}</span>
              <span>CORE: ${device.hardwareType}</span>
            </div>
          </div>
          
          <button style="width: 100%; margin-top: 10px; background-color: #10b981; color: #020617; font-weight: bold; border: none; padding: 6px; border-radius: 6px; font-size: 10px; cursor: pointer; transition: background-color 0.15s;" onclick="window.handleSelectFromMap('${device.deviceId}')">
            Query Telemetry Node
          </button>
        </div>
      `;

      if (markersRef.current[device.deviceId]) {
        // Update marker position & popup contents in place
        markersRef.current[device.deviceId].setLatLng(position);
        markersRef.current[device.deviceId].setIcon(customIcon);
        markersRef.current[device.deviceId].setPopupContent(popupContent);
      } else {
        // Create new marker
        const marker = L.marker(position, { icon: customIcon }).addTo(map);
        marker.bindPopup(popupContent);

        marker.on("click", () => {
          onSelectDevice(device);
        });

        markersRef.current[device.deviceId] = marker;
      }
    });

  }, [devices]);

  // Expose function globally to catch Leaflet click handles in clean React binding
  useEffect(() => {
    (window as any).handleSelectFromMap = (deviceId: string) => {
      const match = devices.find(d => d.deviceId === deviceId);
      if (match) onSelectDevice(match);
    };
    return () => {
      delete (window as any).handleSelectFromMap;
    };
  }, [devices, onSelectDevice]);

  // Center on selected device
  useEffect(() => {
    if (selectedDevice && mapInstanceRef.current) {
      if (!isNaN(selectedDevice.lat) && !isNaN(selectedDevice.lng)) {
        mapInstanceRef.current.setView([selectedDevice.lat, selectedDevice.lng], 13, {
          animate: true,
          duration: 1
        });
        
        // Open popup of matching marker
        const marker = markersRef.current[selectedDevice.deviceId];
        if (marker) {
          marker.openPopup();
        }
      }
    }
  }, [selectedDevice]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative h-full flex flex-col min-h-[400px]">
      <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
        <div>
          <span className="text-slate-100 font-sans font-bold tracking-tight text-sm flex items-center gap-2">
            <Compass className="h-4.5 w-4.5 text-emerald-400" />
            LACP Live Geofence Mapping Node
          </span>
          <p className="text-[10px] text-slate-400 font-mono">Osm tiles with real-time vector markers</p>
        </div>
        <div className="flex gap-2">
          <span className="flex items-center gap-1.5 text-[10px] font-mono text-slate-300 bg-slate-800/80 px-2 py-1 rounded border border-slate-700">
            <span className="h-2 w-2 rounded-full bg-red-400 animate-pulse"></span>
            Chennai Geofence (2.0 km)
          </span>
        </div>
      </div>

      <div className="flex-1 w-full bg-slate-950 relative" style={{ minHeight: "350px" }}>
        <div ref={mapContainerRef} className="absolute inset-0 z-10 w-full h-full" id="geomap" />
      </div>

      <div className="bg-slate-950 border-t border-slate-800 px-4 py-3 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded bg-emerald-500"></span>
          <span className="text-slate-400">Active (LACP Certified)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded bg-amber-500"></span>
          <span className="text-slate-400">Warning Threshold</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded bg-red-500"></span>
          <span className="text-slate-400">Security Breach / Error</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded bg-slate-500"></span>
          <span className="text-slate-400">Node Offline</span>
        </div>
      </div>
    </div>
  );
}
