import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Crosshair, ExternalLink, MapPin, ShieldCheck, X } from 'lucide-react';

export type PremisesLocation = { latitude: number; longitude: number; accuracy: number | null; source: 'gps' | 'map' };

function distanceInMetres(from: { latitude: number; longitude: number }, to: { latitude: number; longitude: number }) {
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const latitudeDelta = toRadians(to.latitude - from.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);
  const a = Math.sin(latitudeDelta / 2) ** 2 + Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(longitudeDelta / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(a));
}

function formatDistance(metres: number) {
  return metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(2)} km`;
}

export function PremisesLocationDialog({
  address,
  existingLocation,
  allowMapLink = false,
  onClose,
  onCapture,
}: {
  address?: string;
  existingLocation?: { latitude: number; longitude: number } | null;
  allowMapLink?: boolean;
  onClose: () => void;
  onCapture: (location: PremisesLocation) => void;
}) {
  const watchId = useRef<number | null>(null);
  const waitTimer = useRef<number | null>(null);
  const latestAccuracy = useRef<number | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [mapPoint, setMapPoint] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState('');
  const [showMapFallback, setShowMapFallback] = useState(false);
  const [mapLink, setMapLink] = useState('');

  function stopWatching() {
    if (watchId.current !== null && 'geolocation' in navigator) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    if (waitTimer.current !== null) window.clearTimeout(waitTimer.current);
    waitTimer.current = null;
  }

  useEffect(
    () => () => {
      if (watchId.current !== null && 'geolocation' in navigator) navigator.geolocation.clearWatch(watchId.current);
      if (waitTimer.current !== null) window.clearTimeout(waitTimer.current);
    },
    [],
  );

  function close() {
    stopWatching();
    onClose();
  }

  function startCapture() {
    stopWatching();
    setError('');
    setAccuracy(null);
    setCurrentLocation(null);
    setMapPoint(null);
    latestAccuracy.current = null;
    setShowMapFallback(false);
    if (!('geolocation' in navigator)) {
      setError(
        allowMapLink
          ? 'This browser cannot access device location. Use a map link to select the workplace instead.'
          : 'This browser cannot access device location. Use a device with GPS to record arrival or departure.',
      );
      setShowMapFallback(allowMapLink);
      return;
    }

    setCapturing(true);
    waitTimer.current = window.setTimeout(() => {
      if (latestAccuracy.current === null || latestAccuracy.current >= 5) {
        stopWatching();
        setCapturing(false);
        setShowMapFallback(allowMapLink);
        setError(
          allowMapLink
            ? 'This device is not providing a precise GPS fix. On desktop, select the premises from a map link or continue on a phone at the workplace.'
            : 'This device has not provided GPS accuracy under 5 m. Move outdoors, enable precise location, and try again.',
        );
      }
    }, 15_000);

    watchId.current = navigator.geolocation.watchPosition(
      position => {
        const nextAccuracy = position.coords.accuracy;
        const nextLocation = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        latestAccuracy.current = nextAccuracy;
        setAccuracy(nextAccuracy);
        setCurrentLocation(nextLocation);
        if (nextAccuracy < 5) {
          stopWatching();
          setCapturing(false);
          onCapture({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: nextAccuracy, source: 'gps' });
          onClose();
        }
      },
      locationError => {
        stopWatching();
        setCapturing(false);
        setShowMapFallback(allowMapLink);
        if (locationError.code === locationError.PERMISSION_DENIED)
          setError(
            allowMapLink
              ? 'Location permission is blocked. Allow location access in your browser settings, or select the premises from a map link.'
              : 'Location permission is blocked. Allow GPS access in your browser settings to record this attendance.',
          );
        else if (locationError.code === locationError.POSITION_UNAVAILABLE)
          setError(
            allowMapLink
              ? 'Your device could not get a GPS fix. Move near a window or outdoors, or select the premises from a map link.'
              : 'Your device could not get a GPS fix. Move near a window or outdoors, then try again.',
          );
        else setError(allowMapLink ? 'GPS is taking too long. Try again or select the premises from a map link.' : 'GPS is taking too long. Try again when your device has a clear location signal.');
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 60_000 },
    );
  }

  function captureMapLink() {
    const link = mapLink.trim();
    const patterns = [
      /@(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/,
      /!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/,
      /[?&](?:q|query|ll)=(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/i,
    ];
    let coordinates: RegExpMatchArray | null = null;
    for (const pattern of patterns) {
      coordinates = link.match(pattern);
      if (coordinates) break;
    }
    const latitude = coordinates ? Number(coordinates[1]) : NaN;
    const longitude = coordinates ? Number(coordinates[2]) : NaN;
    if (
      !/^https?:\/\//i.test(link) ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      setError('Paste a Google Maps URL containing the selected point coordinates. Open the address, choose the premises, then copy the full URL from the browser address bar.');
      return;
    }
    setMapPoint({ latitude, longitude });
    onCapture({ latitude, longitude, accuracy: null, source: 'map' });
    onClose();
  }

  const mapSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address?.trim() || 'workplace')}`;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] grid place-items-end bg-slate-950/60 p-0 backdrop-blur-sm sm:place-items-center sm:p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={event => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <motion.section
          role="dialog"
          aria-modal="true"
          aria-labelledby="premises-location-title"
          className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[18px] border border-white/70 bg-gradient-to-b from-white to-slate-50/50 shadow-[0_30px_80px_-30px_rgba(10,13,26,.55)] sm:max-w-xl sm:rounded-[18px]"
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        >
          <header className="flex items-start justify-between border-b border-slate-900/[0.06] bg-gradient-to-r from-indigo-50/50 to-transparent px-6 py-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-500/25 ring-1 ring-inset ring-white/15">
                <MapPin size={20} />
              </span>
              <div>
                <h2 id="premises-location-title" className="font-display text-lg font-extrabold tracking-[-0.03em] text-slate-950">
                  Set workplace location
                </h2>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close location dialog"
              onClick={close}
              className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={17} />
            </button>
          </header>

          <div className="p-4">
            <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-indigo-50/40 p-4">
              <div className="flex gap-3">
                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-indigo-600" />
                <p className="text-[11px] leading-5 text-indigo-950">
                  GPS fills the location automatically when accuracy is <strong>under 5 metres</strong>.
                  {allowMapLink ? ' For premises setup only, desktop devices can use a selected map point.' : ' Attendance location must be captured by GPS on the device.'}
                </p>
              </div>
            </div>

            <div className="relative mt-4 overflow-hidden rounded-xl border border-slate-900/[0.06] bg-gradient-to-b from-slate-50 to-white p-4 text-center">
              <div className="relative mx-auto grid h-16 w-16 place-items-center">
                {capturing && <span className="absolute inset-0 animate-pulse-ring rounded-xl" />}
                <span className={`relative grid h-16 w-16 place-items-center rounded-xl ring-1 ring-inset ${capturing ? 'bg-gradient-to-br from-indigo-100 to-indigo-50 text-indigo-600 ring-indigo-200/70' : 'bg-white text-slate-400 shadow-sm ring-slate-200'}`}>
                  <Crosshair size={24} className={capturing ? 'animate-pulse' : ''} />
                </span>
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-800">
                {capturing ? 'Finding a precise GPS fix' : showMapFallback ? 'GPS is unavailable on this device' : error ? 'GPS fix unavailable' : 'Ready to capture this premises'}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {accuracy === null ? 'Enable precise location and stand at the workplace.' : `Current accuracy: ${accuracy.toFixed(1)} m · needs under 5 m`}
              </p>
            </div>

            {existingLocation && (
              <div className="mt-3 rounded-xl border border-slate-900/[0.06] bg-white/70 px-3.5 py-3 text-[10px]">
                <p className="font-semibold text-slate-700">Previous workplace point</p>
                <p className="mt-1 font-mono text-[11px] text-slate-600">
                  {existingLocation.latitude.toFixed(6)}, {existingLocation.longitude.toFixed(6)}
                </p>
                {currentLocation && (
                  <p className="mt-1 text-slate-500">
                    Distance from current device location: <strong className="font-semibold text-slate-700">{formatDistance(distanceInMetres(existingLocation, currentLocation))}</strong>
                    {accuracy !== null && ` (accuracy ${accuracy.toFixed(1)} m)`}
                  </p>
                )}
                {!currentLocation && mapPoint && (
                  <p className="mt-1 text-slate-500">
                    Distance from selected map point: <strong className="font-semibold text-slate-700">{formatDistance(distanceInMetres(existingLocation, mapPoint))}</strong>
                  </p>
                )}
              </div>
            )}

            {error && (
              <p role="alert" className="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[11px] leading-5 text-amber-800">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                {error}
              </p>
            )}

            {showMapFallback && (
              <div className="mt-4 rounded-xl border border-slate-900/[0.07] bg-white/70 p-4">
                <h3 className="text-xs font-bold text-slate-800">Select the premises in Google Maps</h3>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">
                  Open the address, choose the exact workplace on the map, then copy the full URL from the browser address bar. Short share links are not supported.
                </p>
                <a
                  href={mapSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost mt-3 h-9 px-3 text-[11px]"
                >
                  Open premises in Maps <ExternalLink size={13} />
                </a>
                <label className="mt-3 grid gap-1.5 text-[10px] font-semibold text-slate-600">
                  Google Maps URL
                  <input
                    value={mapLink}
                    onChange={event => setMapLink(event.target.value)}
                    type="url"
                    inputMode="url"
                    placeholder="https://www.google.com/maps/..."
                    className="field-shell h-10 rounded-xl px-3 text-xs font-normal text-slate-800 outline-none"
                  />
                </label>
                <button type="button" onClick={captureMapLink} className="btn-primary mt-2 h-10 w-full text-xs">
                  Use selected map point
                </button>
                <p className="mt-2 text-[9px] text-slate-400">Map-selected locations are not GPS-accuracy verified.</p>
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button type="button" onClick={close} className="btn-ghost h-11 flex-1 text-sm">
                Cancel
              </button>
              <button type="button" onClick={startCapture} disabled={capturing} className="btn-primary h-11 flex-[1.5] text-sm">
                {capturing ? 'Waiting for GPS…' : 'Try precise GPS'}
              </button>
            </div>
            <p className="mt-4 text-center text-[10px] leading-4 text-slate-400">
              Location permission is requested by your browser. Presence stores this fix as the workplace reference.
            </p>
          </div>
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}
