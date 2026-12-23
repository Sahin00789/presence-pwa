import { api } from '../../../api/client';
import type { AttendanceChallenge, AttendanceClockResult, AttendanceVerificationType, BlinkLivenessAttestation } from '../../../app/types';

export type AttendanceChallengeInput = {
  organisationId: string;
  assignmentId: string;
  verificationType: AttendanceVerificationType;
};

export type AttendanceClockInput = AttendanceChallengeInput & {
  challengeNonce: string;
  embedding: number[];
  modelVersion: string;
  embeddingVersion: string;
  location: { latitude: number; longitude: number; accuracyMeters: number };
  liveness: BlinkLivenessAttestation;
};

export function requestAttendanceChallenge(input: AttendanceChallengeInput) {
  return api<AttendanceChallenge>('/employee/attendance/challenge', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function submitAttendanceClock(input: AttendanceClockInput) {
  const path = input.verificationType === 'ARRIVAL' ? '/employee/attendance/clock-in' : '/employee/attendance/clock-out';
  return api<AttendanceClockResult>(path, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function currentCoordinates(): Promise<{ latitude: number; longitude: number; accuracyMeters: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('This device cannot provide a location fix.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => resolve({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracyMeters: position.coords.accuracy,
      }),
      error => {
        const message = error.code === error.PERMISSION_DENIED
          ? 'Location permission was denied. Allow location access to record attendance.'
          : error.code === error.TIMEOUT
            ? 'Getting your location timed out. Move to an open area and try again.'
            : 'Your location could not be determined. Try again.';
        reject(new Error(message));
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  });
}
