export const defaultProfilePhoto = 'assets/perfil.png';

function storageKey(userId: string): string {
  return `nexus:foto-perfil:v1:${userId}`;
}

export function loadProfilePhoto(userId: string, metadata: Record<string, unknown>): string {
  try {
    const stored = window.localStorage.getItem(storageKey(userId));
    if (stored === '') { return defaultProfilePhoto; }
    if (stored?.startsWith('data:image/jpeg;base64,')) { return stored; }
  } catch {
    // The account photo remains available when storage is disabled.
  }

  const legacy = metadata['avatar_url'] || metadata['picture'];
  return typeof legacy === 'string' && legacy ? legacy : defaultProfilePhoto;
}

export function saveProfilePhoto(userId: string, photo: string): void {
  window.localStorage.setItem(storageKey(userId), photo);
}

export function renderProfilePhoto(source: HTMLImageElement | HTMLVideoElement, width: number, height: number): string {
  if (!width || !height) { throw new Error('Imagem vazia'); }
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 320;
  const context = canvas.getContext('2d');
  if (!context) { throw new Error('Imagem indisponível'); }

  const crop = Math.min(width, height);
  context.fillStyle = '#f1f5fa';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, (width - crop) / 2, (height - crop) / 2, crop, crop, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', .82);
}

export async function readProfilePhoto(file: File): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) { throw new Error('Formato inválido'); }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const candidate = new Image();
      candidate.onload = () => resolve(candidate);
      candidate.onerror = reject;
      candidate.src = url;
    });
    return renderProfilePhoto(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}
