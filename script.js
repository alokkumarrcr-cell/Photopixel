const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// Tries your original path first, then root folder
const IMAGE_PATHS = [
    "./images/photo.jpg",
    "./photo (3).jpg",
    "./photo.jpg"
];

let dots = [];
let animationFrame = null;
let time = 0;

function tryLoadPaths(index = 0) {
    if (index >= IMAGE_PATHS.length) {
        drawStatusMessage("Photo not found. Click 'Change Photo' below to pick it.");
        return;
    }

    const img = new Image();
    img.onload = () => {
        try {
            buildDotsFromImage(img);
        } catch (err) {
            drawStatusMessage("Browser blocked local file access. Click 'Change Photo' or run with VS Code Live Server.");
            console.error(err);
        }
    };
    img.onerror = () => tryLoadPaths(index + 1);
    img.src = IMAGE_PATHS[index];
}

function drawStatusMessage(text) {
    canvas.width = 640;
    canvas.height = 180;
    ctx.fillStyle = "#111111";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.font = "15px Arial";
    ctx.textAlign = "center";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
}

function removeLightBackdrop(pixels, width, height) {
    const visited = new Uint8Array(width * height);
    const stack = [];

    function isBackgroundColor(idx) {
        const r = pixels[idx];
        const g = pixels[idx + 1];
        const b = pixels[idx + 2];
        const brightness = (r + g + b) / 3;
        return brightness > 125 && b >= r - 18;
    }

    for (let x = 0; x < width; x++) stack.push(x, 0);
    const maxEdgeY = Math.floor(height * 0.75);
    for (let y = 0; y < maxEdgeY; y++) {
        stack.push(0, y);
        stack.push(width - 1, y);
    }

    while (stack.length > 0) {
        const y = stack.pop();
        const x = stack.pop();
        const pos = y * width + x;

        if (visited[pos]) continue;
        visited[pos] = 1;

        const idx = pos * 4;
        if (!isBackgroundColor(idx)) continue;

        pixels[idx] = 0;
        pixels[idx + 1] = 0;
        pixels[idx + 2] = 0;

        if (x > 0 && !visited[pos - 1]) stack.push(x - 1, y);
        if (x < width - 1 && !visited[pos + 1]) stack.push(x + 1, y);
        if (y > 0 && !visited[pos - width]) stack.push(x, y - 1);
        if (y < height - 1 && !visited[pos + width]) stack.push(x, y + 1);
    }
}

function buildDotsFromImage(img) {
    const targetWidth = 540;
    const scale = targetWidth / img.width;
    canvas.width = targetWidth;
    canvas.height = Math.round(img.height * scale);

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    removeLightBackdrop(pixels, canvas.width, canvas.height);

    const spacing = 7;
    const maxRadius = spacing * 0.45;
    dots = [];

    for (let y = Math.floor(spacing / 2); y < canvas.height; y += spacing) {
        for (let x = Math.floor(spacing / 2); x < canvas.width; x += spacing) {
            const index = (y * canvas.width + x) * 4;
            const r = pixels[index];
            const g = pixels[index + 1];
            const b = pixels[index + 2];

            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            const adjusted = Math.min(1, Math.max(0, (lum - 0.16) / 0.72));
            const contrasted = Math.pow(adjusted, 0.85);
            const baseRadius = contrasted * maxRadius;

            if (baseRadius > 0.35) {
                dots.push({
                    x,
                    y,
                    baseRadius,
                    alpha: 0.35 + contrasted * 0.65,
                    phase: (x * 0.02) + (y * 0.02)
                });
            }
        }
    }

    startAnimation();
}

function animate() {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    time += 0.045;

    for (const dot of dots) {
        const wave = Math.sin(time + dot.phase) * 0.16 * dot.baseRadius;
        const radius = Math.max(0.25, dot.baseRadius + wave);

        ctx.beginPath();
        ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${dot.alpha})`;
        ctx.fill();
    }

    animationFrame = requestAnimationFrame(animate);
}

function startAnimation() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animate();
}

document.getElementById("effectButton").onclick = function () {
    time = 0;
    startAnimation();
};

document.getElementById("imageUpload").onchange = function (e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => buildDotsFromImage(img);
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
};

tryLoadPaths();