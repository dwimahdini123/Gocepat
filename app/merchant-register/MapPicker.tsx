'use client'

import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Fix marker icon issue with Leaflet in React
const icon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

interface MapPickerProps {
  onLocationSelect: (lat: number, lng: number) => void;
  defaultLocation?: { lat: number, lng: number };
}

function LocationMarker({ onLocationSelect, defaultLocation }: MapPickerProps) {
  const [position, setPosition] = useState<L.LatLng | null>(
    defaultLocation ? new L.LatLng(defaultLocation.lat, defaultLocation.lng) : null
  )

  const map = useMapEvents({
    click(e) {
      setPosition(e.latlng)
      onLocationSelect(e.latlng.lat, e.latlng.lng)
    },
  })

  // Center map if default location changes (e.g. from GPS)
  useEffect(() => {
    if (defaultLocation) {
      const newPos = new L.LatLng(defaultLocation.lat, defaultLocation.lng)
      setPosition(newPos)
      map.flyTo(newPos, map.getZoom())
    }
  }, [defaultLocation, map])

  return position === null ? null : (
    <Marker 
      position={position} 
      icon={icon} 
      draggable={true}
      eventHandlers={{
        dragend: (e) => {
          const marker = e.target
          const pos = marker.getLatLng()
          setPosition(pos)
          onLocationSelect(pos.lat, pos.lng)
        },
      }}
    />
  )
}

export default function MapPicker({ onLocationSelect, defaultLocation }: MapPickerProps) {
  return (
    <div className="h-[300px] w-full rounded-xl overflow-hidden border border-gray-200 shadow-inner z-0 relative">
      <MapContainer 
        center={defaultLocation || { lat: -6.200000, lng: 106.816666 }} 
        zoom={15} 
        scrollWheelZoom={true} 
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker onLocationSelect={onLocationSelect} defaultLocation={defaultLocation} />
      </MapContainer>
    </div>
  )
}
