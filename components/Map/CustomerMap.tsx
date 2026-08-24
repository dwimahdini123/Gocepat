'use client'

import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Custom icons
const pickupIcon = L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

const destinationIcon = L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

const driverIcon = L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

function MapUpdater({ 
  pickup, 
  destination,
  routeCoordinates,
  driverLocation
}: { 
  pickup: [number, number] | null, 
  destination: [number, number] | null,
  routeCoordinates: [number, number][],
  driverLocation?: [number, number] | null
}) {
  const map = useMap()
  
  useEffect(() => {
    if (routeCoordinates.length > 0) {
      const bounds = L.latLngBounds(routeCoordinates)
      map.fitBounds(bounds, { padding: [50, 50] })
    } else if (pickup && !destination) {
      map.setView(pickup, 15)
    } else if (destination && !pickup) {
      map.setView(destination, 15)
    }
  }, [pickup, destination, routeCoordinates, map]) // we omit driverLocation here to prevent auto-panning on every update unless needed

  return null
}

function MapClickListener({ onMapClick }: { onMapClick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick(e.latlng.lat, e.latlng.lng)
      }
    },
  })
  return null
}

interface CustomerMapProps {
  pickup: [number, number] | null;
  destination: [number, number] | null;
  routeCoordinates: [number, number][];
  driverLocation?: [number, number] | null;
  onLocationInit: (lat: number, lng: number) => void;
  onMapClick?: (lat: number, lng: number) => void;
}

export default function CustomerMap({ pickup, destination, routeCoordinates, driverLocation, onLocationInit, onMapClick }: CustomerMapProps) {
  const [error, setError] = useState<string | null>(null)
  const [defaultPos, setDefaultPos] = useState<[number, number] | null>(null)

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude
          const lng = pos.coords.longitude
          setDefaultPos([lat, lng])
          onLocationInit(lat, lng)
        },
        (err) => {
          setError(err.message)
          // Default ke Monas Jakarta
          const lat = -6.1754
          const lng = 106.8272
          setDefaultPos([lat, lng])
          onLocationInit(lat, lng)
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      )
    } else {
      setError("Browser tidak mendukung GPS")
      setDefaultPos([-6.1754, 106.8272])
      onLocationInit(-6.1754, 106.8272)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!defaultPos) return <div className="h-full w-full bg-gray-100 animate-pulse rounded-xl flex items-center justify-center">Mendapatkan lokasi...</div>

  const centerPos = pickup || defaultPos

  return (
    <div className="relative h-full w-full rounded-xl overflow-hidden shadow-md border border-gray-200">
      <MapContainer 
        center={centerPos} 
        zoom={15} 
        scrollWheelZoom={true} 
        style={{ height: '100%', width: '100%', zIndex: 10 }}
      >
        <MapUpdater pickup={pickup} destination={destination} routeCoordinates={routeCoordinates} driverLocation={driverLocation} />
        <MapClickListener onMapClick={onMapClick} />
        
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        
        {pickup && (
          <Marker position={pickup} icon={pickupIcon}>
            <Popup>Titik Jemput</Popup>
          </Marker>
        )}
        
        {destination && (
          <Marker position={destination} icon={destinationIcon}>
            <Popup>Tujuan</Popup>
          </Marker>
        )}

        {driverLocation && (
          <Marker position={driverLocation} icon={driverIcon}>
            <Popup>Driver Anda</Popup>
          </Marker>
        )}

        {routeCoordinates.length > 0 && (
          <Polyline 
            positions={routeCoordinates} 
            color="#059669" // Emerald 600
            weight={5}
            opacity={0.8}
          />
        )}
      </MapContainer>
      
      {error && (
        <div className="absolute top-4 left-4 right-4 z-[400] bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded-lg text-sm shadow-sm">
          Gagal mendapatkan lokasi GPS: {error}. Menampilkan lokasi default (Jakarta).
        </div>
      )}
    </div>
  )
}
