import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Platform,
  Image,
  Modal,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { uploadImageToDrive, deleteFileFromDrive, extractDriveFileId } from "../../services/googleDrive";
import { buildSpinFromVideo } from "../../services/gemSpin";
import {
  GEM_TYPES,
  GEM_COLORS,
  GEM_SHAPES,
  GEM_TREATMENTS,
  treatmentOptionsFor,
  GEM_ORIGINS,
  GEM_CERT_LABS,
  GEM_CLARITY_GRADES,
  GEM_FILLER_TYPES,
  CLARITY_TREATMENT_KEYS,
  INVENTORY_STATUSES,
  BIRTH_MONTHS,
  GEM_TYPE_BY_KEY,
  buildGemTitle,
} from "../../assets/data/gemstoneOptions";
import GemTypeIcon from "./GemTypeIcon";
import FacetedGem, { colorsFromCss } from "./FacetedGem";
import ShapeIcon from "./ShapeIcon";
import MonthTile from "./MonthTile";
import IconPicker from "./IconPicker";
import { certInfo } from "./gemUtils";
import VideoThumb from "./VideoThumb";

const MAX_IMAGES = 6;
const MAX_VIDEOS = 3;
const SKU_REGEX = /^[A-Z]{3}-\d{8}$/;

const alertMsg = (msg) => {
  if (typeof window !== "undefined" && window.alert) window.alert(msg);
};

const toNum = (v) => {
  const t = String(v ?? "").trim().replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};

const pickFile = (accept) =>
  new Promise((resolve) => {
    if (Platform.OS !== "web" || typeof document === "undefined") {
      alertMsg("La subida de archivos solo está disponible en la web.");
      return resolve(null);
    }
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = (e) => resolve(e.target.files?.[0] || null);
    input.click();
  });

function Pills({ options, value, onChange, multi = false, disabled }) {
  const isOn = (k) => (multi ? (value || []).includes(k) : value === k);
  return (
    <View style={s.pillRow}>
      {options.map((o) => (
        <TouchableOpacity
          key={o.key}
          disabled={disabled}
          style={[s.pill, isOn(o.key) && s.pillOn]}
          onPress={() => {
            if (multi) {
              const cur = value || [];
              onChange(cur.includes(o.key) ? cur.filter((x) => x !== o.key) : [...cur, o.key]);
            } else {
              onChange(value === o.key ? null : o.key);
            }
          }}
        >
          <Text style={[s.pillText, isOn(o.key) && s.pillTextOn]}>
            {isOn(o.key) && multi ? "✓ " : ""}
            {o.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const Field = ({ label, hint, children }) => (
  <View style={s.field}>
    <Text style={s.label}>{label}</Text>
    {!!hint && <Text style={s.hint}>{hint}</Text>}
    {children}
  </View>
);

/**
 * Loose-gem form. Two modes:
 *  - default: its own popup (used to edit an existing gem);
 *  - `embedded`: only the fields, to sit inside the jewelry popup when Categoría = GEMAS.
 *    Name and SKU then come from the jewelry form (`extName`/`extSku`) and the parent
 *    calls `ref.current.save()` from its own Guardar button.
 */
const GemstoneFormModal = forwardRef(function GemstoneFormModal(
  { gem, seed, visible, embedded = false, extName = "", extSku = "", onClose, onSave, onDelete, onLockedChange },
  ref
) {
  const { width: winW, height: winH } = useWindowDimensions();
  const narrow = winW < 600;
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [gemType, setGemType] = useState(null);
  const [variety, setVariety] = useState("");
  const [colors, setColors] = useState([]);
  const [shape, setShape] = useState(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [caratWeight, setCaratWeight] = useState("");
  const [price, setPrice] = useState("");
  const [treatment, setTreatment] = useState(null);
  const [clarityGrade, setClarityGrade] = useState(null); // f1 | f2 | f3
  const [fillerType, setFillerType] = useState(null); // A | B | unidentified (emeralds)
  const [certLab, setCertLab] = useState(null); // lab key (gia, ssef…) or null = no certificate
  const [certLabName, setCertLabName] = useState("");
  const [certNumber, setCertNumber] = useState("");
  const [origin, setOrigin] = useState(null);
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("");
  const [depth, setDepth] = useState("");
  const [countInStock, setCountInStock] = useState("1");
  const [inventoryStatus, setInventoryStatus] = useState("available");
  const [isFeatured, setIsFeatured] = useState(false);

  const [images, setImages] = useState([]); // [{ imageUrl, driveFileId }]
  const [videos, setVideos] = useState([]); // [{ videoUrl, driveFileId, fileName }]
  const [spin, setSpin] = useState([]); // [{ imageUrl, fileId }]

  const [busy, setBusy] = useState(null); // text describing the running upload
  const [busyKind, setBusyKind] = useState(null); // "image" | "video" | "spin"
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  // Drive files the admin removed/replaced; deleted only after a successful save.
  const pendingDeletes = useRef([]);

  useEffect(() => {
    pendingDeletes.current = [];
    setBusy(null);
    setProgress(0);
    setSaving(false);
    if (gem) {
      setName(gem.name || "");
      setSku(gem.sku || "");
      setDescription(gem.description || "");
      setGemType(gem.gemType || null);
      setVariety(gem.variety || "");
      setColors(gem.colors || []);
      setShape(gem.shape || null);
      setMoreOpen(!!(gem.caratWeight != null || gem.treatment || gem.origin || gem.certified || gem.description || gem.length != null || gem.width != null || gem.depth != null));
      setCaratWeight(gem.caratWeight != null ? String(gem.caratWeight) : "");
      setPrice(gem.price != null ? String(gem.price) : "");
      setTreatment(gem.treatment || null);
      setClarityGrade(gem.clarityGrade || null);
      setFillerType(gem.fillerType || null);
      const ci = certInfo(gem);
      setCertLab(ci ? ci.key || "other" : null);
      setCertLabName(ci && ci.key === "other" && ci.label !== "Otro laboratorio" ? ci.label : "");
      setCertNumber(ci && ci.number ? ci.number : "");
      setOrigin(gem.origin || null);
      setLength(gem.length != null ? String(gem.length) : "");
      setWidth(gem.width != null ? String(gem.width) : "");
      setDepth(gem.depth != null ? String(gem.depth) : "");
      setCountInStock(gem.countInStock != null ? String(gem.countInStock) : "1");
      setInventoryStatus(gem.inventoryStatus || "available");
      setIsFeatured(gem.isFeatured === true);

      // Raw (un-normalized) values are what we persist, so read them from the doc.
      const urls = gem.rawImages || gem.images || [];
      const ids = gem.driveFileIds || [];
      setImages(urls.map((u, i) => ({ imageUrl: u, driveFileId: ids[i] || extractDriveFileId(u) })));
      const vUrls = gem.videos || [];
      const vIds = gem.videoFileIds || [];
      setVideos(vUrls.map((u, i) => ({ videoUrl: u, driveFileId: vIds[i] || null, fileName: `Video ${i + 1}` })));
      const sUrls = gem.rawSpinFrames || gem.spinFrames || [];
      const sIds = gem.spinFileIds || [];
      setSpin(sUrls.map((u, i) => ({ imageUrl: u, fileId: sIds[i] || extractDriveFileId(u) })));
    } else {
      setMoreOpen(false);
      setName(seed?.name || ""); setSku(seed?.sku || ""); setDescription(""); setGemType(null); setVariety(""); setColors([]);
      setShape(null); setCaratWeight(""); setPrice(""); setTreatment(null); setClarityGrade(null); setFillerType(null);
      setCertLab(null); setCertLabName(""); setCertNumber(""); setOrigin(null); setLength(""); setWidth(""); setDepth("");
      setCountInStock("1"); setInventoryStatus("available"); setIsFeatured(false);
      setImages([]); setVideos([]); setSpin([]);
    }
  }, [gem, visible, seed]);

  const locked = saving || !!busy;
  useEffect(() => { onLockedChange && onLockedChange(locked); }, [locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (label, fn, kind) => {
    setBusy(label);
    setBusyKind(kind || null);
    setProgress(0);
    try {
      await fn();
    } catch (err) {
      alertMsg(`Error: ${err?.message || "No se pudo subir el archivo."}`);
    } finally {
      setBusy(null);
      setBusyKind(null);
      setProgress(0);
    }
  };

  const addImage = async () => {
    if (images.length >= MAX_IMAGES) return;
    const file = await pickFile("image/*");
    if (!file) return;
    await run("Subiendo imagen…", async () => {
      const r = await uploadImageToDrive(file, setProgress);
      setImages((prev) => [...prev, { imageUrl: r.imageUrl, driveFileId: r.fileId }]);
    }, "image");
  };

  const removeImage = (idx) => {
    const it = images[idx];
    if (it?.driveFileId) pendingDeletes.current.push(it.driveFileId);
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const makeCover = (idx) =>
    setImages((prev) => [prev[idx], ...prev.filter((_, i) => i !== idx)]);

  const addVideo = async () => {
    if (videos.length >= MAX_VIDEOS) return;
    const file = await pickFile("video/*");
    if (!file) return;
    // A turntable video should become the draggable 360° view, not a plain player.
    if (typeof window !== "undefined" && window.confirm &&
        window.confirm("¿Este video es un giro 360° de la gema (sobre un plato giratorio)?\n\nAceptar = vista 360° (el cliente la gira arrastrando con el mouse).\nCancelar = video normal.")) {
      return addSpin(file);
    }
    await run(`Subiendo video (${(file.size / 1048576).toFixed(1)} MB)… puede tardar unos minutos`, async () => {
      const r = await uploadImageToDrive(file, setProgress);
      setVideos((prev) => [
        ...prev,
        { videoUrl: `https://drive.google.com/file/d/${r.fileId}/preview`, driveFileId: r.fileId, fileName: file.name },
      ]);
    }, "video");
  };

  const removeVideo = (idx) => {
    const it = videos[idx];
    if (it?.driveFileId) pendingDeletes.current.push(it.driveFileId);
    setVideos((prev) => prev.filter((_, i) => i !== idx));
  };

  const addSpin = async (given) => {
    const file = given && given.name ? given : await pickFile("video/*");
    if (!file) return;
    await run("Generando vista 360°…", async () => {
      const frames = await buildSpinFromVideo(file, (p, phase) => {
        setProgress(p);
        setBusy(phase === "extract" ? "Extrayendo cuadros del video…" : "Subiendo cuadros 360°…");
      });
      // Replace any previous spin only once the new one is fully uploaded.
      spin.forEach((f) => f.fileId && pendingDeletes.current.push(f.fileId));
      setSpin(frames.map((f) => ({ imageUrl: f.imageUrl, fileId: f.fileId })));
    }, "spin");
  };

  const removeSpin = () => {
    spin.forEach((f) => f.fileId && pendingDeletes.current.push(f.fileId));
    setSpin([]);
  };

  const flushDeletes = async () => {
    const ids = pendingDeletes.current;
    pendingDeletes.current = [];
    await Promise.all(ids.map((id) => deleteFileFromDrive(id).catch((e) => console.warn("Drive delete failed", e))));
  };

  const handleSave = async () => {
    if (!gemType) return alertMsg("Selecciona el tipo de gema.");
    const carat = toNum(caratWeight);
    if (Number.isNaN(carat) || (carat != null && carat <= 0)) return alertMsg("El peso en quilates no es válido.");
    const priceN = toNum(price);
    if (Number.isNaN(priceN)) return alertMsg("El precio no es válido.");
    const dims = { length: toNum(length), width: toNum(width), depth: toNum(depth) };
    if (Object.values(dims).some((v) => Number.isNaN(v))) return alertMsg("Las medidas deben ser números.");
    const skuValue = (embedded ? extSku : sku).trim().toUpperCase();
    if (!SKU_REGEX.test(skuValue)) return alertMsg("El SKU debe tener el formato AAA-12345678 (3 letras mayúsculas, guión, 8 dígitos).");
    if (images.length === 0) return alertMsg("Sube al menos 1 imagen. Las fotos son obligatorias para publicar.");
    const stock = toNum(countInStock);
    if (stock == null || Number.isNaN(stock) || stock < 0) return alertMsg("El stock no es válido.");

    setSaving(true);
    try {
      const data = {
        name: (embedded ? extName : name).trim() || buildGemTitle({ caratWeight: carat, gemType, colors, variety }),
        sku: skuValue,
        description: description.trim() || null,
        gemType,
        variety: gemType === "sapphire" ? variety.trim() || null : null,
        colors,
        shape,
        caratWeight: carat,
        price: priceN,
        treatment,
        clarityGrade: CLARITY_TREATMENT_KEYS.includes(treatment) && gemType === "emerald" ? clarityGrade || null : null,
        fillerType: CLARITY_TREATMENT_KEYS.includes(treatment) && gemType === "emerald" ? fillerType || null : null,
        certified: !!certLab,
        certLab: certLab || null,
        certLabName: certLab === "other" ? certLabName.trim() || null : null,
        certNumber: certLab ? certNumber.trim() || null : null,
        origin,
        ...dims,
        countInStock: Math.floor(stock),
        inventoryStatus,
        isFeatured,
        images: images.map((x) => x.imageUrl),
        driveFileIds: images.map((x) => x.driveFileId).filter(Boolean),
        videos: videos.map((x) => x.videoUrl),
        videoFileIds: videos.map((x) => x.driveFileId).filter(Boolean),
        spinFrames: spin.map((x) => x.imageUrl),
        spinFileIds: spin.map((x) => x.fileId).filter(Boolean),
      };
      await onSave(gem?.id || null, data);
      await flushDeletes();
      onClose();
    } catch (err) {
      alertMsg(err?.message || "No se pudo guardar la gema.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (typeof window !== "undefined" && window.confirm &&
        !window.confirm("¿Eliminar esta gema? También se eliminarán sus archivos de Google Drive.")) return;
    try {
      const ids = [
        ...(gem.driveFileIds || []),
        ...(gem.videoFileIds || []),
        ...(gem.spinFileIds || []),
      ];
      await Promise.all(ids.map((id) => deleteFileFromDrive(id).catch(() => {})));
      await onDelete(gem.id);
      onClose();
    } catch (err) {
      alertMsg(err?.message || "No se pudo eliminar la gema.");
    }
  };

  useImperativeHandle(ref, () => ({ save: handleSave }));

  const dimInput = (label, v, set) => (
    <View style={{ flex: 1, minWidth: 100 }}>
      <Text style={s.subLabel}>{label} (mm)</Text>
      <TextInput style={s.input} value={v} onChangeText={set} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#bbb" editable={!locked} />
    </View>
  );

  const fields = (
    <>
            {!!busy && (
              <View style={s.busy}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <ActivityIndicator size="small" color="#1c1c1c" />
                  <Text style={[s.busyText, { flex: 1 }]}>{busy} {Math.round(progress)}%</Text>
                </View>
                <View style={s.progressTrack}><View style={[s.progressFill, { width: `${Math.max(3, Math.min(100, progress))}%` }]} /></View>
                <Text style={s.busyHint}>No cierres esta ventana hasta que termine.</Text>
              </View>
            )}

            <Field label="Tipo de gema *">
              <IconPicker options={GEM_TYPES} value={gemType} onChange={(k) => {
                setGemType(k);
                if (treatment && !treatmentOptionsFor(k).some((o) => o.key === treatment)) setTreatment(null);
              }} disabled={locked} renderIcon={(t) => <GemTypeIcon type={t} size={44} />} />
            </Field>

            <Field label="Color (selección múltiple)">
              <IconPicker options={GEM_COLORS} value={colors} onChange={setColors} multi disabled={locked} renderIcon={(c) => <FacetedGem colors={colorsFromCss(c.hex)} size={44} />} />
            </Field>

            <Field label="Forma">
              <IconPicker options={GEM_SHAPES} value={shape} onChange={setShape} disabled={locked} renderIcon={(sh) => <ShapeIcon shape={sh.key} size={46} />} />
            </Field>

            {gemType === "sapphire" && (
              <Field label="Variedad (zafiros)" hint="Escríbela como aparece en el informe, por ejemplo: Padparadscha, Zafiro azul, Zafiro rosa…">
                <TextInput style={s.input} value={variety} onChangeText={setVariety} placeholder="Ej. Padparadscha" placeholderTextColor="#bbb" editable={!locked} />
              </Field>
            )}

            <Field label="Piedra del mes de nacimiento" hint="Se llena sola según el tipo de gema; así aparece en el filtro de la tienda.">
              {(() => {
                const matches = BIRTH_MONTHS.map((m, i) => ({ m, i })).filter(({ m }) => gemType && m.types.includes(gemType));
                if (!matches.length) {
                  return <Text style={{ fontSize: 13, color: "#888" }}>{gemType ? "Esta gema no es piedra de ningún mes." : "Elige primero el tipo de gema."}</Text>;
                }
                return (
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
                    {matches.map(({ m, i }) => (
                      <View key={m.key} style={{ alignItems: "center", width: 88 }}>
                        <MonthTile abbr={m.abbr} number={i + 1} hex={GEM_TYPE_BY_KEY[m.types[0]].hex} selected />
                        <Text style={{ marginTop: 6, fontSize: 12, color: "#333", fontWeight: "600" }}>{m.label}</Text>
                      </View>
                    ))}
                  </View>
                );
              })()}
            </Field>

            <View style={[s.field, { flexDirection: "row", flexWrap: "wrap", gap: 12 }]}>
              <View style={{ flex: 1, minWidth: 100 }}>
                <Text style={s.label}>Precio (USD)</Text>
                <TextInput style={s.input} value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="3870" placeholderTextColor="#bbb" editable={!locked} />
              </View>
              <View style={{ flex: 1, minWidth: 100 }}>
                <Text style={s.label}>Stock</Text>
                <TextInput style={s.input} value={countInStock} onChangeText={setCountInStock} keyboardType="number-pad" editable={!locked} />
              </View>
            </View>

            {!embedded && (
              <>
            <Field label="Título" hint="Si lo dejas vacío se genera solo (ej. “2.58 quilates Zafiro Durazno”).">
              <TextInput style={s.input} value={name} onChangeText={setName} placeholder={buildGemTitle({ caratWeight, gemType, colors, variety }) || "2.58 quilates Zafiro Durazno"} placeholderTextColor="#bbb" editable={!locked} />
            </Field>

            <Field label="SKU *" hint="Formato: 3 letras + guión + 8 dígitos (ej. ARE-78445123)">
              <TextInput
                style={[s.input, s.mono]}
                value={sku}
                onChangeText={(v) => setSku(v.toUpperCase().replace(/[^A-Z0-9-]/g, ""))}
                placeholder="AAA-12345678"
                placeholderTextColor="#bbb"
                maxLength={12}
                editable={!locked}
              />
            </Field>

              </>
            )}

            <Field label={`Imágenes (1–${MAX_IMAGES}) *`} hint="La primera es la portada en el catálogo. Toca ★ para hacer portada.">
              <View style={s.slotRow}>
                {images.map((im, idx) => (
                  <View key={`${im.driveFileId || im.imageUrl}-${idx}`} style={s.slot}>
                    <Image source={{ uri: im.imageUrl }} style={s.slotImg} resizeMode="cover" />
                    {idx === 0 && <View style={s.coverBadge}><Text style={s.coverText}>Portada</Text></View>}
                    <TouchableOpacity style={s.slotX} onPress={() => removeImage(idx)} disabled={locked}><Text style={s.slotXText}>✕</Text></TouchableOpacity>
                    {idx > 0 && (
                      <TouchableOpacity style={s.slotStar} onPress={() => makeCover(idx)} disabled={locked}><Text style={s.slotXText}>★</Text></TouchableOpacity>
                    )}
                  </View>
                ))}
                {busyKind === "image" && (
                  <View style={[s.slot, s.slotEmpty]}>
                    <ActivityIndicator size="small" color="#1c1c1c" />
                    <Text style={s.slotLabel}>{Math.round(progress)}%</Text>
                  </View>
                )}
                {images.length < MAX_IMAGES && (
                  <TouchableOpacity style={[s.slot, s.slotEmpty]} onPress={addImage} disabled={locked}>
                    <Text style={s.plus}>+</Text>
                    <Text style={s.slotLabel}>Imagen</Text>
                  </TouchableOpacity>
                )}
              </View>
            </Field>

            <Field label={`Videos (opcional, máx. ${MAX_VIDEOS})`} hint="Hasta 150 MB por video. Los videos grandes se suben por partes y pueden tardar unos minutos.">
              <View style={s.slotRow}>
                {videos.map((v, idx) => (
                  <View key={`${v.driveFileId || idx}`} style={[s.slot, s.slotVideo]}>
                    <VideoThumb url={v.videoUrl} />
                    <View style={s.slotNameBar}><Text style={s.slotNameBarText} numberOfLines={1}>{v.fileName}</Text></View>
                    <TouchableOpacity style={s.slotX} onPress={() => removeVideo(idx)} disabled={locked}><Text style={s.slotXText}>✕</Text></TouchableOpacity>
                  </View>
                ))}
                {busyKind === "video" && (
                  <View style={[s.slot, s.slotEmpty, s.slotVideo]}>
                    <ActivityIndicator size="small" color="#1c1c1c" />
                    <Text style={s.slotLabel}>{Math.round(progress)}%</Text>
                    <Text style={s.slotName}>Subiendo…</Text>
                  </View>
                )}
                {videos.length < MAX_VIDEOS && (
                  <TouchableOpacity style={[s.slot, s.slotEmpty, s.slotVideo]} onPress={addVideo} disabled={locked}>
                    <Text style={s.plus}>▶</Text>
                    <Text style={s.slotLabel}>Video</Text>
                  </TouchableOpacity>
                )}
              </View>
            </Field>

            <Field
              label="Vista 360° (opcional)"
              hint="Sube un video corto de la gema girando una vuelta completa sobre un plato giratorio (≈5–10 s, fondo fijo). Lo convertimos en cuadros para que el cliente pueda arrastrar y girar la gema."
            >
              {spin.length > 0 ? (
                <View style={s.spinRow}>
                  <Image source={{ uri: spin[0].imageUrl }} style={s.spinThumb} resizeMode="cover" />
                  <View style={{ flex: 1 }}>
                    <Text style={s.spinTitle}>360° listo · {spin.length} cuadros</Text>
                    <View style={{ flexDirection: "row", gap: 14, marginTop: 6 }}>
                      <TouchableOpacity onPress={addSpin} disabled={locked}><Text style={s.link}>Reemplazar</Text></TouchableOpacity>
                      <TouchableOpacity onPress={removeSpin} disabled={locked}><Text style={[s.link, { color: "#c0392b" }]}>Quitar</Text></TouchableOpacity>
                    </View>
                  </View>
                </View>
              ) : (
                <TouchableOpacity style={s.spinBtn} onPress={addSpin} disabled={locked}>
                  <Text style={s.spinBtnText}>⟳  Subir video para vista 360°</Text>
                </TouchableOpacity>
              )}
            </Field>

            <Field label="Estado">
              <Pills options={INVENTORY_STATUSES} value={inventoryStatus} onChange={(k) => setInventoryStatus(k || "available")} disabled={locked} />
            </Field>

            <View style={s.field}>
              <TouchableOpacity style={[s.check, isFeatured && s.checkOn]} onPress={() => setIsFeatured(!isFeatured)} disabled={locked}>
                <Text style={s.checkText}>Destacar en “Lo más popular”</Text>
                {isFeatured && <Text style={s.checkText}>✓</Text>}
              </TouchableOpacity>
            </View>

            <View style={s.field}>
              <TouchableOpacity style={[s.check, moreOpen && s.checkOn]} onPress={() => setMoreOpen(!moreOpen)} disabled={locked}>
                <Text style={[s.checkText, { flex: 1, paddingRight: 8 }]}>Más detalles (opcional): quilates, medidas, tratamiento, origen, certificado, descripción</Text>
                <Text style={s.checkText}>{moreOpen ? "▲" : "▼"}</Text>
              </TouchableOpacity>
            </View>
            {moreOpen && (
              <View>
            <View style={[s.field, { flexDirection: "row", flexWrap: "wrap", gap: 12 }]}>
              <View style={{ flex: 1, minWidth: 100 }}>
                <Text style={s.label}>Quilates (ct)</Text>
                <TextInput style={s.input} value={caratWeight} onChangeText={setCaratWeight} keyboardType="decimal-pad" placeholder="2.58" placeholderTextColor="#bbb" editable={!locked} />
              </View>
            </View>

            <Field label="Tratamiento">
              <Pills options={treatmentOptionsFor(gemType)} value={treatment} onChange={setTreatment} disabled={locked} />
            </Field>

            {CLARITY_TREATMENT_KEYS.includes(treatment) && gemType === "emerald" && (
              <>
                <Field label="Clasificación del material de relleno (esmeraldas)" hint="Tipo A: aceites, ceras y/o resinas naturales · Tipo B: resinas artificiales (epóxicas).">
                  <Pills
                    options={GEM_FILLER_TYPES.map((f) => ({ key: f.key, label: f.label }))}
                    value={fillerType}
                    onChange={setFillerType}
                    disabled={locked}
                  />
                </Field>
                <Field label="Grado de tratamiento (esmeraldas)" hint="Como indica el informe (GIA): F1 menor · F2 moderada · F3 significativa.">
                  <Pills
                    options={GEM_CLARITY_GRADES.map((g) => ({ key: g.key, label: `${g.label} · ${g.desc}` }))}
                    value={clarityGrade}
                    onChange={setClarityGrade}
                    disabled={locked}
                  />
                </Field>
              </>
            )}

            <Field label="Certificado (opcional)" hint="Elige el laboratorio. Con el número, el cliente puede ir a verificarlo en la página del laboratorio (GIA, IGI, GRS, SSEF, Gübelin, Lotus, CGL). Las gemas con GIA muestran su emblema.">
              <Pills
                options={[{ key: "none", label: "Sin certificado" }, ...GEM_CERT_LABS]}
                value={certLab || "none"}
                onChange={(k) => setCertLab(!k || k === "none" ? null : k)}
                disabled={locked}
              />
              {certLab === "other" && (
                <TextInput style={[s.input, { marginTop: 10 }]} value={certLabName} onChangeText={setCertLabName} placeholder="Nombre del laboratorio" placeholderTextColor="#bbb" editable={!locked} />
              )}
              {!!certLab && (
                <TextInput style={[s.input, { marginTop: 10 }]} value={certNumber} onChangeText={setCertNumber} placeholder="Número de certificado (opcional)" placeholderTextColor="#bbb" editable={!locked} />
              )}
            </Field>

            <Field label="Origen">
              <Pills options={GEM_ORIGINS.map((o) => ({ key: o, label: o }))} value={origin} onChange={setOrigin} disabled={locked} />
            </Field>

            <View style={[s.field, { flexDirection: "row", flexWrap: "wrap", gap: 12 }]}>
              {dimInput("Largo", length, setLength)}
              {dimInput("Ancho", width, setWidth)}
              {dimInput("Profundidad", depth, setDepth)}
            </View>

            <Field label="Descripción">
              <TextInput style={[s.input, { minHeight: 90, textAlignVertical: "top" }]} multiline value={description} onChangeText={setDescription} placeholder="Notas sobre color, claridad, corte…" placeholderTextColor="#bbb" editable={!locked} />
            </Field>

              </View>
            )}


            {!embedded && (
            <View style={[s.actions, narrow && { flexWrap: "wrap", gap: 12 }]}>
              {gem ? (
                <TouchableOpacity style={s.delBtn} onPress={handleDelete} disabled={locked}>
                  <Text style={s.delText}>Eliminar</Text>
                </TouchableOpacity>
              ) : <View />}
              <View style={{ flexDirection: "row", gap: 10 }}>
                <TouchableOpacity style={s.cancelBtn} onPress={onClose} disabled={saving}>
                  <Text style={s.cancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.saveBtn, locked && { opacity: 0.5 }]} onPress={handleSave} disabled={locked}>
                  {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={s.saveText}>Guardar</Text>}
                </TouchableOpacity>
              </View>
            </View>
            )}
    </>
  );

  if (embedded) return fields;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[s.overlay, narrow && { padding: 8 }]} onPress={onClose}>
        <Pressable style={s.modal} onPress={(e) => e.stopPropagation()}>
          <View style={s.header}>
            <Text style={s.title}>{gem ? "Editar gema suelta" : "Crear gema suelta"}</Text>
            <TouchableOpacity onPress={onClose}><Text style={s.close}>✕</Text></TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: Math.max(280, Math.min(620, winH * 0.92 - 90)) }} showsVerticalScrollIndicator={false}>
            {fields}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
});

export default GemstoneFormModal;

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center", padding: 24 },
  modal: { backgroundColor: "#fff", borderRadius: 16, width: "100%", maxWidth: 680, maxHeight: "92%" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, borderBottomWidth: 1, borderBottomColor: "#eee" },
  title: { fontSize: 18, fontWeight: "700", color: "#1a1a1a" },
  close: { fontSize: 24, color: "#666" },
  field: { marginTop: 20, paddingHorizontal: 20 },
  label: { fontSize: 13, fontWeight: "600", color: "#333", marginBottom: 8 },
  subLabel: { fontSize: 11, fontWeight: "600", color: "#666", marginBottom: 6 },
  hint: { fontSize: 12, color: "#777", marginBottom: 8, lineHeight: 16 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, paddingVertical: 11, paddingHorizontal: 14, fontSize: 15, backgroundColor: "#fff" },
  mono: { fontFamily: Platform.OS === "web" ? "monospace" : "Courier", letterSpacing: 1.2, fontWeight: "700" },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { paddingVertical: 7, paddingHorizontal: 13, borderRadius: 20, borderWidth: 1, borderColor: "#ddd", backgroundColor: "#fafafa" },
  pillOn: { backgroundColor: "#1c1c1c", borderColor: "#1c1c1c" },
  pillText: { fontSize: 11, fontWeight: "700", color: "#555", letterSpacing: 0.4 },
  pillTextOn: { color: "#fff" },
  slotRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  slot: { width: 110, height: 110, borderRadius: 10, overflow: "hidden", borderWidth: 1, borderColor: "#e2e0dc", backgroundColor: "#fafafa", alignItems: "center", justifyContent: "center" },
  slotEmpty: { borderStyle: "dashed" },
  slotVideo: { backgroundColor: "#f0f0f8", borderColor: "#c8c8e8", padding: 6 },
  slotImg: { width: "100%", height: "100%" },
  slotNameBar: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.55)", paddingVertical: 3, paddingHorizontal: 5 },
  slotNameBarText: { color: "#fff", fontSize: 9, fontWeight: "600" },
  slotName: { fontSize: 10, color: "#444", fontWeight: "600", textAlign: "center", marginTop: 4 },
  plus: { fontSize: 28, color: "#888" },
  slotLabel: { fontSize: 12, color: "#666", fontWeight: "700" },
  slotX: { position: "absolute", top: 4, right: 4, backgroundColor: "rgba(0,0,0,0.65)", width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  slotStar: { position: "absolute", bottom: 4, right: 4, backgroundColor: "rgba(0,0,0,0.65)", width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  slotXText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  coverBadge: { position: "absolute", top: 4, left: 4, backgroundColor: "rgba(28,28,28,0.9)", paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  coverText: { color: "#fff", fontSize: 9, fontWeight: "800", textTransform: "uppercase" },
  spinRow: { flexDirection: "row", alignItems: "center", gap: 14, padding: 12, borderWidth: 1, borderColor: "#e2e0dc", borderRadius: 10, backgroundColor: "#fafafa" },
  spinThumb: { width: 64, height: 64, borderRadius: 8 },
  spinTitle: { fontSize: 14, fontWeight: "700", color: "#1a1a1a" },
  spinBtn: { borderWidth: 1, borderStyle: "dashed", borderColor: "#aaa", borderRadius: 10, paddingVertical: 16, alignItems: "center", backgroundColor: "#fafafa" },
  spinBtnText: { fontSize: 14, fontWeight: "700", color: "#333" },
  link: { fontSize: 13, fontWeight: "700", color: "#1c1c1c", textDecorationLine: "underline" },
  check: { flexDirection: "row", justifyContent: "space-between", padding: 14, borderWidth: 1, borderColor: "#ddd", borderRadius: 8 },
  checkOn: { backgroundColor: "#f0ede8", borderColor: "#1c1c1c" },
  checkText: { fontSize: 14, fontWeight: "600", color: "#222" },
  busy: { marginHorizontal: 20, marginTop: 12, marginBottom: 4, padding: 12, borderRadius: 8, backgroundColor: "#f0ede8", borderWidth: 1, borderColor: "#d9d2c2", ...(Platform.OS === "web" ? { position: "sticky", top: 8, zIndex: 20 } : {}) },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: "#ddd6c6", marginTop: 10, overflow: "hidden" },
  progressFill: { height: 6, backgroundColor: "#1c1c1c" },
  busyHint: { fontSize: 11, color: "#777", marginTop: 8 },
  busyText: { fontSize: 13, fontWeight: "600", color: "#333" },
  actions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, marginTop: 10, borderTopWidth: 1, borderTopColor: "#eee" },
  delBtn: { paddingVertical: 11, paddingHorizontal: 18, borderRadius: 8, backgroundColor: "#fde8e6" },
  delText: { color: "#c0392b", fontWeight: "700" },
  cancelBtn: { paddingVertical: 11, paddingHorizontal: 18, borderRadius: 8, borderWidth: 1, borderColor: "#ddd" },
  cancelText: { color: "#555", fontWeight: "600" },
  saveBtn: { paddingVertical: 11, paddingHorizontal: 24, borderRadius: 8, backgroundColor: "#1c1c1c", minWidth: 100, alignItems: "center" },
  saveText: { color: "#fff", fontWeight: "700" },
});
