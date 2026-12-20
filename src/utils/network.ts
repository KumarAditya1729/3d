interface NavigatorConnectionLike {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
}

function getConnection(): NavigatorConnectionLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NavigatorConnectionLike;
    mozConnection?: NavigatorConnectionLike;
    webkitConnection?: NavigatorConnectionLike;
  };
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
}

export function isSaveData(): boolean {
  return Boolean(getConnection()?.saveData);
}

/**
 * Returns true on Save-Data, 2G, slow-2G, 3G, or sub-2.5 Mbps links
 * so heavy 3D upgrades, MP4 textures, and high-res avatars are skipped cleanly.
 */
export function isLowBandwidth(): boolean {
  const conn = getConnection();
  if (!conn) return false;
  if (conn.saveData) return true;
  const t = conn.effectiveType;
  if (t === 'slow-2g' || t === '2g' || t === '3g') return true;
  if (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 2.5) {
    return true;
  }
  return false;
}
