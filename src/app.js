import { characters, copyPools, decorSets, metaOptions, suggestions, themes, weathers } from "./data/catalog.js";

const $ = (id) => document.getElementById(id);
const random = (items) => items[Math.floor(Math.random() * items.length)];
const sample = (items, count) => [...items].sort(() => Math.random() - .5).slice(0, count);
const today = new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit", weekday: "short" }).format(new Date());
const state = {
  weather: weathers[0], temperature: 22, theme: themes.find((item) => item.id === "apricot"),
  character: characters[0], customImage: "", copy: "", suggestion: "", decor: decorSets[0], metas: [],
  layout: 0, ratio: "square", showCharacter: true
};

function boot() {
  renderControls();
  bindEvents();
  generate(true);
}
function renderControls() {
  $("weatherGrid").innerHTML = weathers.map((item) => `<button class="weather-chip ${item.id === state.weather.id ? "active" : ""}" data-weather="${item.id}"><img src="${item.art}" alt="">${item.name}</button>`).join("");
  $("characterGrid").innerHTML = characters.map((item) => `<button class="character-button ${item.id === state.character.id ? "active" : ""}" data-character="${item.id}" title="${item.name}"><img src="${item.file}" alt="${item.name}"></button>`).join("");
  $("themeGrid").innerHTML = themes.map((item) => `<button class="theme-button ${item.id === state.theme.id ? "active" : ""}" data-theme="${item.id}"><i style="--swatch:${item.bg}"></i>${item.name}</button>`).join("");
}
function bindEvents() {
  $("weatherGrid").addEventListener("click", (event) => {
    const button = event.target.closest("[data-weather]"); if (!button) return;
    state.weather = weathers.find((item) => item.id === button.dataset.weather);
    state.theme = themes.find((item) => item.id === state.weather.accent) || state.theme;
    $("customWeather").value = ""; renderControls(); generate();
  });
  $("themeGrid").addEventListener("click", (event) => {
    const button = event.target.closest("[data-theme]"); if (!button) return;
    state.theme = themes.find((item) => item.id === button.dataset.theme); renderControls(); updateCard();
  });
  $("characterGrid").addEventListener("click", (event) => {
    const button = event.target.closest("[data-character]"); if (!button) return;
    state.character = characters.find((item) => item.id === button.dataset.character); state.customImage = ""; renderControls(); updateCard();
  });
  $("temperatureInput").addEventListener("input", (event) => { state.temperature = Number(event.target.value || 0); updateCard(); });
  $("customWeather").addEventListener("input", (event) => { if (event.target.value.trim()) state.weather = { ...state.weather, name: event.target.value.trim() }; updateCard(); });
  $("ratioSelect").addEventListener("change", (event) => { state.ratio = event.target.value; updateCard(); });
  $("showCharacter").addEventListener("change", (event) => { state.showCharacter = event.target.checked; updateCard(); });
  $("uploadInput").addEventListener("change", readUpload);
  $("generateButton").addEventListener("click", () => generate());
  $("refreshButton").addEventListener("click", () => generate(false, true));
  $("copyButton").addEventListener("click", copyText);
  $("exportButton").addEventListener("click", exportPng);
  $("modeButton").addEventListener("click", () => {
    document.body.classList.toggle("dark");
    $("modeButton").textContent = document.body.classList.contains("dark") ? "日" : "夜";
  });
}
function generate(initial = false, sentenceOnly = false) {
  const pool = [...(copyPools[state.weather.id] || []), ...copyPools.common];
  state.copy = random(pool); state.suggestion = random(suggestions);
  if (!sentenceOnly) {
    state.decor = random(decorSets); state.metas = sample(metaOptions, 3); state.layout = Math.floor(Math.random() * 6);
  } else {
    state.decor = random(decorSets); state.layout = Math.floor(Math.random() * 6);
  }
  updateCard(); setStatus(sentenceOnly ? "换好啦，今天也可以是另一种语气。" : "新的气压签已经生成。");
}
function updateCard() {
  const card = $("moodCard");
  card.className = `mood-card ${state.ratio} layout-${state.layout}${state.customImage ? " has-custom-photo" : ""}`;
  card.style.cssText = `--card-bg:${state.theme.bg};--card-ink:${state.theme.ink};--card-soft:${state.theme.soft};--card-pop:${state.theme.pop}`;
  $("cardDate").textContent = today;
  $("weatherArt").src = weatherArtFor(state.weather); $("weatherName").textContent = state.weather.name;
  $("temperature").innerHTML = `${state.temperature}<span>°C</span>`;
  $("moodCopy").textContent = state.copy; $("suggestion").textContent = `今日宜：${state.suggestion}`;
  $("metaList").innerHTML = state.metas.map(([key, value]) => `<span class="meta-item">${key} / ${value}</span>`).join("");
  $("decorLayer").innerHTML = state.decor.map((item, index) => `<span class="decor decor-${index} decor-${item}"></span>`).join("");
  renderWeatherMotion();
  $("characterFrame").hidden = !state.showCharacter;
  $("photoAtmosphere").hidden = !state.showCharacter;
  const personalImage = state.customImage || state.character.file;
  $("characterImage").src = personalImage;
  $("photoBackground").src = personalImage;
}
function renderWeatherMotion() {
  const kind = state.weather.id;
  const motion = $("weatherMotion");
  const particleKinds = {
    drizzle: ["rain", 12], rain: ["rain", 18], downpour: ["rain", 28], storm: ["rain", 20],
    snow: ["snow", 20], fog: ["mist", 5], cloudy: ["cloud", 4], overcast: ["cloud", 5],
    wind: ["wind", 7], sunny: ["spark", 9], humid: ["spark", 6], sunset: ["spark", 7], night: ["star", 14]
  };
  const [particle, count] = particleKinds[kind] || ["spark", 6];
  motion.className = `weather-motion motion-${particle} weather-${kind}`;
  motion.innerHTML = Array.from({ length: count }, (_, index) => {
    const left = (index * 37 + 11) % 101, delay = ((index * 1.7) % 7).toFixed(1), duration = (4.6 + (index % 5) * .8).toFixed(1);
    const size = 4 + (index % 4) * 2, top = (index * 29 + 8) % 88;
    return `<i style="--left:${left}%;--top:${top}%;--delay:${delay}s;--duration:${duration}s;--size:${size}px"></i>`;
  }).join("");
}
function readUpload(event) {
  const file = event.target.files[0]; if (!file) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) return setStatus("请选择 5MB 以内的 PNG、JPG 或 WebP 图片。");
  const reader = new FileReader();
  reader.onload = () => { state.customImage = reader.result; updateCard(); setStatus("你的图片已经放进卡片里了。"); };
  reader.readAsDataURL(file);
}
async function copyText() {
  const text = `${state.copy}\n今日宜：${state.suggestion}`;
  try { await navigator.clipboard.writeText(text); setStatus("文案已经复制好。"); } catch { setStatus("当前浏览器没有开放复制权限。"); }
}
async function exportPng() {
  const sizes = { square: [1080, 1080], portrait: [1080, 1440], story: [1080, 1920] };
  const [width, height] = sizes[state.ratio]; const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  const weatherImg = await loadImage(weatherArtFor(state.weather));
  const characterImg = state.showCharacter ? await loadImage(state.customImage || state.character.file) : null;
  paintCanvas(ctx, width, height, weatherImg, characterImg);
  if (characterImg) paintCharacter(ctx, characterImg, width, height);
  await saveOrShare(canvas);
}
function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image(); image.onload = () => resolve(image); image.onerror = () => resolve(null); image.src = src;
  });
}
function weatherArtFor(weather) {
  return weather.art || weathers.find((item) => item.id === weather.id)?.art || weathers[0].art;
}
function paintCanvas(ctx, width, height, weatherImg, characterImg = null) {
  const sx = width / 1080, sy = height / 1080, margin = 74 * sx;
  ctx.fillStyle = state.theme.bg; ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width * .82, height * .12, 20, width * .82, height * .12, width * .66); glow.addColorStop(0, state.theme.pop); glow.addColorStop(1, "transparent"); ctx.fillStyle = glow; ctx.fillRect(0,0,width,height);
  ctx.globalAlpha = .2; ctx.fillStyle = state.theme.ink; for (let i=0;i<240;i++) ctx.fillRect(Math.random()*width,Math.random()*height,1.2*sx,1.2*sx); ctx.globalAlpha=1;
  ctx.strokeStyle = state.theme.soft; ctx.globalAlpha=.7; ctx.beginPath(); ctx.moveTo(margin, 128*sy); ctx.lineTo(width-margin,128*sy); ctx.stroke(); ctx.globalAlpha=1;
  text(ctx,"TODAY'S AIR NOTE",margin,92*sy,18*sx,"Arial",state.theme.ink,.7, "700");
  text(ctx,today,width-margin,92*sy,18*sx,"Arial",state.theme.ink,.7,"700","right");
  const weatherCenterX=width*.76,weatherCenterY=height*.29,weatherSize=340*sx;
  ctx.save(); ctx.globalAlpha=.14; ctx.fillStyle=state.theme.pop; ctx.beginPath(); ctx.arc(weatherCenterX,weatherCenterY,215*sx,0,Math.PI*2); ctx.fill(); ctx.restore();
  if (characterImg) paintPhotoAtmosphere(ctx,characterImg,width,height);
  if (weatherImg) ctx.drawImage(weatherImg,weatherCenterX-weatherSize/2,weatherCenterY-weatherSize/2,weatherSize,weatherSize);
  text(ctx,state.weather.name,margin,225*sy,31*sx,"Arial",state.theme.ink,.9,"700");
  text(ctx,String(state.temperature),margin,415*sy,190*sx,"Georgia",state.theme.ink,1,"400");
  text(ctx,"°C",margin+270*sx,282*sy,48*sx,"Arial",state.theme.ink,.9);
  const copyY = height - 360*sy; text(ctx,"A SMALL MOOD NOTE",margin,copyY,18*sx,"Arial",state.theme.ink,.68,"700");
  wrap(ctx,state.copy,margin,copyY+52*sy,width*.56,45*sx,1.42,state.theme.ink,"serif",3);
  ctx.fillStyle=state.theme.pop; ctx.globalAlpha=.8; ctx.fillRect(margin, height-176*sy, width*.58, 54*sy); ctx.globalAlpha=1;
  text(ctx,`今日宜：${state.suggestion}`,margin+16*sx,height-141*sy,21*sx,"Arial",state.theme.ink,.92);
  state.metas.forEach(([key,value],index)=> text(ctx,`${key} / ${value}`,margin+index*245*sx,height-72*sy,16*sx,"Arial",state.theme.ink,.78));
  paintCanvasDecor(ctx,width,height,sx,sy);
}
function paintPhotoAtmosphere(ctx,img,width,height) {
  const sx=width/1080,sy=height/1080;
  ctx.save();
  ctx.globalAlpha=state.customImage ? .34 : .18;
  ctx.filter=`blur(${42*sx}px) saturate(.82)`;
  ctx.beginPath(); ctx.roundRect(width*.53,height*.12,width*.47,height*.68,90*sx); ctx.clip();
  drawCover(ctx,img,width*.49,height*.08,width*.58,height*.72);
  ctx.filter="none";
  ctx.globalAlpha=.16; ctx.fillStyle=state.theme.pop; ctx.fillRect(width*.51,height*.1,width*.51,height*.72);
  ctx.restore();
}
function paintCanvasDecor(ctx,width,height,sx,sy) {
  ctx.save(); ctx.strokeStyle=state.theme.soft; ctx.fillStyle=state.theme.pop; ctx.globalAlpha=.72;
  ctx.beginPath(); ctx.arc(width-104*sx,144*sy,18*sx,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(width-167*sx,182*sy); ctx.lineTo(width-139*sx,182*sy); ctx.moveTo(width-153*sx,168*sy); ctx.lineTo(width-153*sx,196*sy); ctx.stroke();
  ctx.globalAlpha=.42; for(let index=0;index<4;index++){ctx.beginPath();ctx.arc(width-(180+index*22)*sx,height-110*sy,4*sx,0,Math.PI*2);ctx.fill();} ctx.restore();
}
function paintCharacter(ctx,img,width,height) {
  const sx=width/1080,size=(state.customImage ? 380 : 320)*sx,x=width-size-62*sx,y=height*(state.customImage ? .45 : .49); ctx.save(); ctx.globalAlpha=.97; ctx.fillStyle=state.theme.pop; ctx.beginPath(); ctx.roundRect(x,y,size,size,64*sx); ctx.fill(); ctx.strokeStyle=state.theme.soft; ctx.globalAlpha=.42; ctx.lineWidth=2*sx; ctx.stroke(); ctx.globalAlpha=.98; if(state.customImage) drawCover(ctx,img,x+18*sx,y+18*sx,size-36*sx,size-36*sx); else ctx.drawImage(img,x+18*sx,y+18*sx,size-36*sx,size-36*sx); ctx.restore();
}
function drawCover(ctx,img,x,y,width,height) {
  const ratio=Math.max(width/img.width,height/img.height),sw=width/ratio,sh=height/ratio,sx=(img.width-sw)/2,sy=(img.height-sh)/2;
  ctx.drawImage(img,sx,sy,sw,sh,x,y,width,height);
}
function text(ctx,value,x,y,size,font,color,alpha=1,weight="400",align="left"){ctx.save();ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.font=`${weight} ${size}px ${font}`;ctx.textAlign=align;ctx.fillText(value,x,y);ctx.restore();}
function wrap(ctx,value,x,y,maxWidth,size,lineHeight,color,font,maxLines=99){ctx.save();ctx.fillStyle=color;ctx.font=`500 ${size}px ${font}`;let line="",lineNo=0;for(const char of value){if(ctx.measureText(line+char).width>maxWidth){ctx.fillText(line,x,y+lineNo*size*lineHeight);line=char;lineNo++;if(lineNo>=maxLines-1)break;}else line+=char;}ctx.fillText(line,x,y+lineNo*size*lineHeight);ctx.restore();}
async function saveOrShare(canvas) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const filename = `今日气压签-${Date.now()}.png`;
  const file = new File([blob], filename, { type: "image/png" });
  const isMobile = matchMedia("(pointer: coarse)").matches || innerWidth <= 820;
  if (isMobile && navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "今日气压签", text: "保存图片后，就可以发朋友圈啦。" });
      setStatus("图片已交给系统分享。保存时请选择“存储图像”或“保存到相册”。", 5200);
      return;
    } catch (error) {
      if (error.name === "AbortError") {
        setStatus("已取消分享。再次点击可重新保存。");
        return;
      }
    }
  }
  downloadBlob(blob, filename);
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a"); link.download = filename; link.href = url; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
  setStatus("PNG 已下载。手机端可在下载通知中打开图片并保存到相册。", 5200);
}
function setStatus(message, duration = 2600){$("status").textContent=message;clearTimeout(setStatus.timer);setStatus.timer=setTimeout(()=> $("status").textContent="",duration);}
boot();
