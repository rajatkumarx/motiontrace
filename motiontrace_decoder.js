/*
 * Author: Rajat Kumar
 * Date: 2026-12-22
 *
 * Sensor Logger decoder for the MotionTrace IMU logger (XIAO nRF52840 Sense).
 * Each Bluetooth packet holds several samples. The columns show the last one for the live preview;
 * packetHex keeps the whole packet, so every sample is recorded.
 */
const SERVICE_UUID = "4a9d0001-7c2e-4f3b-9e1a-5b8c6d2f0e71";
const DATA_UUID = "4a9d0002-7c2e-4f3b-9e1a-5b8c6d2f0e71";

const HEADER_BYTES = 10;
const SAMPLE_BYTES = 12;
const PACKET_FORMAT = 1;
const G_PER_COUNT = 0.488e-3;
const DPS_PER_COUNT = 70e-3;

function onPacket(deviceId, data) {
  if (!data || data.length < HEADER_BYTES + SAMPLE_BYTES) return null;
  if ((data.length - HEADER_BYTES) % SAMPLE_BYTES !== 0 || data[0] !== PACKET_FORMAT) return null;
  const last = data.length - SAMPLE_BYTES;
  const value = (index, scale) => Number((data.readInt16LE(last + index * 2) * scale).toFixed(5));
  return {
    accelerometer_x_g: value(0, G_PER_COUNT),
    accelerometer_y_g: value(1, G_PER_COUNT),
    accelerometer_z_g: value(2, G_PER_COUNT),
    gyroscope_x_dps: value(3, DPS_PER_COUNT),
    gyroscope_y_dps: value(4, DPS_PER_COUNT),
    gyroscope_z_dps: value(5, DPS_PER_COUNT),
    sequence: data.readUInt32LE(2),
    deviceTime: data.readUInt32LE(6),
    sampleCount: (data.length - HEADER_BYTES) / SAMPLE_BYTES,
    packetHex: data.toString("hex"),
  };
}

export const decoder = {
  decoderName: "motiontrace",
  name: "XIAO-IMU",
  start: async () => {},
  stop: async () => {},
  notify: [{ service: SERVICE_UUID, characteristic: DATA_UUID, onNotification: onPacket }],
  units: "Accelerometer in g, gyroscope in degrees per second, deviceTime in milliseconds",
  frequency: "104 Hz, sent in packets of up to 19 samples",
};

export const tests = [
  {
    given: {
      data: [{
        service: SERVICE_UUID,
        characteristic: DATA_UUID,
        data: "010405000000e8030000" + "000000000008000000000000" + "00040000ff076400000038ff",
      }],
    },
    expected: {
      accelerometer_x_g: 0.49971,
      accelerometer_y_g: 0,
      accelerometer_z_g: 0.99894,
      gyroscope_x_dps: 7,
      gyroscope_y_dps: 0,
      gyroscope_z_dps: -14,
      sequence: 5,
      deviceTime: 1000,
      sampleCount: 2,
      packetHex: "010405000000e803000000000000000800000000000000040000ff076400000038ff",
    },
  },
];
