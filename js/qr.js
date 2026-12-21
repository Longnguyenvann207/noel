/**
 * Tạo mã QR Code thuần ES Module (sử dụng thư viện qrcode-generator nội bộ trong ./vendor/qrcode.mjs)
 * Hoạt động offline 100% và ổn định trên GitHub Pages.
 */
import qrcode from './vendor/qrcode.mjs';

/**
 * Vẽ mã QR sắc nét lên thẻ canvas với viền an toàn chuẩn quét Zalo/Camera.
 */
export function renderQrToCanvas(canvas, text, options = {}) {
  const size = options.size || 280;
  const margin = options.margin ?? 3;
  const darkColor = options.darkColor || '#132820';
  const lightColor = options.lightColor || '#fdf9f0';

  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();

  const moduleCount = qr.getModuleCount();
  const totalCells = moduleCount + margin * 2;
  const cellSize = size / totalCells;

  const dpr = Math.min(window.devicePixelRatio || 2, 3);
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.fillStyle = lightColor;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = darkColor;
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.isDark(row, col)) {
        const x = Math.floor((col + margin) * cellSize);
        const y = Math.floor((row + margin) * cellSize);
        const w = Math.ceil((col + margin + 1) * cellSize) - x;
        const h = Math.ceil((row + margin + 1) * cellSize) - y;
        ctx.fillRect(x, y, w, h);
      }
    }
  }
}

/**
 * Xuất file PNG thiệp QR trang trí Noel sắc nét (640x820) để người dùng tải về in hoặc gửi.
 */
export function downloadQrPng(text, meta = {}) {
  const width = 640;
  const height = 820;
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');

  // Nền xanh thông đêm sang trọng
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0f281f');
  bg.addColorStop(1, '#071410');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Khung viền vàng ánh kim
  ctx.strokeStyle = '#d9b36c';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, width - 52, height - 52);

  ctx.strokeStyle = 'rgba(217, 179, 108, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Tiêu đề
  ctx.textAlign = 'center';
  ctx.fillStyle = '#efd092';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText("Noël D'Or", width / 2, 92);

  ctx.fillStyle = '#fff8ec';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText(meta.title || 'Thiệp Giáng Sinh Dành Tặng Bạn', width / 2, 138, width - 100);

  if (meta.recipientName) {
    ctx.fillStyle = '#e4dccd';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText(`Gửi tặng: ${meta.recipientName}`, width / 2, 176, width - 100);
  }

  // Nền giấy kem chứa mã QR
  const qrBoxSize = 400;
  const qrBoxX = (width - qrBoxSize) / 2;
  const qrBoxY = 216;
  ctx.fillStyle = '#fdf9f0';
  ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
  ctx.strokeStyle = '#d9b36c';
  ctx.lineWidth = 3;
  ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const moduleCount = qr.getModuleCount();
  const margin = 3;
  const cellSize = qrBoxSize / (moduleCount + margin * 2);

  ctx.fillStyle = '#12261e';
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.isDark(row, col)) {
        const x = qrBoxX + Math.floor((col + margin) * cellSize);
        const y = qrBoxY + Math.floor((row + margin) * cellSize);
        const w = Math.ceil((col + margin + 1) * cellSize) - Math.floor((col + margin) * cellSize);
        const h = Math.ceil((row + margin + 1) * cellSize) - Math.floor((row + margin) * cellSize);
        ctx.fillRect(x, y, w, h);
      }
    }
  }

  ctx.fillStyle = '#cbc1af';
  ctx.font = '500 19px sans-serif';
  ctx.fillText('Quét mã bằng Camera hoặc Zalo để mở thiệp', width / 2, 672);

  if (meta.senderName) {
    ctx.fillStyle = '#efd092';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText(`Thương gửi từ ${meta.senderName}`, width / 2, 720, width - 100);
  }

  ctx.fillStyle = 'rgba(203, 193, 175, 0.7)';
  ctx.font = '400 14px monospace';
  ctx.fillText(`ID: ${meta.cardId || ''}`, width / 2, 766);

  const dataUrl = out.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `thiep-noel-qr-${meta.cardId || 'card'}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
