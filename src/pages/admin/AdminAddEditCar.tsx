import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CAR_BRANDS, CAR_FEATURES_CATALOG, PAKISTAN_CITIES } from '../../config/constants';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { adminService, storageService } from '../../services/api';
import { slugify } from '../../lib/format';
import { Modal } from '../../components/ui/Modal';
import type { BodyType, CarCondition, CarImage, CarStatus, FuelType, TransmissionType } from '../../types/database';

export default function AdminAddEditCar() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const { token } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const tempCarUuid = useMemo(() => crypto.randomUUID(), []);
  const carStorageId = id || tempCarUuid;

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [brand, setBrand] = useState('Toyota');
  const [model, setModel] = useState('');
  const [variant, setVariant] = useState('');
  const [year, setYear] = useState('2024');
  const [pricePkr, setPricePkr] = useState('');
  const [condition, setCondition] = useState<CarCondition>('used');
  const [status, setStatus] = useState<CarStatus>('available');
  const [isFeatured, setIsFeatured] = useState(false);

  const [engineCc, setEngineCc] = useState('');
  const [mileageKm, setMileageKm] = useState('0');
  const [fuelType, setFuelType] = useState<FuelType>('petrol');
  const [transmission, setTransmission] = useState<TransmissionType>('automatic');
  const [bodyType, setBodyType] = useState<BodyType>('sedan');
  const [color, setColor] = useState('');
  const [city, setCity] = useState('Lahore');
  const [registrationCity, setRegistrationCity] = useState('Lahore');
  const [ownership, setOwnership] = useState('1st Owner');
  const [assembly, setAssembly] = useState('Local');
  const [features, setFeatures] = useState<string[]>(['ABS + EBD']);
  const [customFeature, setCustomFeature] = useState('');
  const [description, setDescription] = useState('');

  const [inspectionScore, setInspectionScore] = useState('9.5');
  const [inspectionDate, setInspectionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [inspectionReportUrl, setInspectionReportUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [images, setImages] = useState<CarImage[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  useEffect(() => {
    document.title = `${isEdit ? 'Edit Car' : 'Add New Car'} — Elite Motors Admin`;
    if (isEdit && token && id) {
      adminService.getCars(token).then((res) => {
        const found = res.items.find((c) => c.id === id);
        if (!found) return;
        setTitle(found.title);
        setSlug(found.slug);
        setBrand(found.brand);
        setModel(found.model);
        setVariant(found.variant || '');
        setYear(String(found.year));
        setPricePkr(String(found.price_pkr));
        setCondition(found.condition);
        setStatus(found.status);
        setIsFeatured(found.is_featured);
        setEngineCc(found.engine_cc ? String(found.engine_cc) : '');
        setMileageKm(String(found.mileage_km));
        setFuelType(found.fuel_type);
        setTransmission(found.transmission);
        setBodyType(found.body_type);
        setColor(found.color || '');
        setCity(found.city);
        setRegistrationCity(found.registration_city || '');
        setOwnership(found.ownership || '');
        setAssembly(found.assembly || '');
        setFeatures(found.features || []);
        setDescription(found.description || '');
        setInspectionScore(found.inspection_score ? String(found.inspection_score) : '');
        setInspectionDate(found.inspection_date || '');
        setInspectionReportUrl(found.inspection_report_url || '');
        setVideoUrl(found.video_url || '');
        setImages(found.car_images || []);
        setIsDirty(false);
      });
    }
  }, [id, isEdit, token]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingImages(true);
    try {
      for (const file of files) {
        try {
          const uploaded = await storageService.uploadCarImage(file, carStorageId);
          setImages((prev) => [
            ...prev,
            {
              id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              car_id: carStorageId,
              storage_path: uploaded.storage_path,
              url: uploaded.url,
              alt_text: title || file.name,
              sort_order: prev.length,
              is_cover: prev.length === 0,
              created_at: new Date().toISOString(),
            },
          ]);
          setIsDirty(true);
        } catch (err: unknown) {
          showToast(err instanceof Error ? err.message : `Failed to upload ${file.name}.`, 'error');
        }
      }
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleInspectionPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    try {
      const url = await storageService.uploadInspectionReport(file, carStorageId);
      setInspectionReportUrl(url);
      setIsDirty(true);
      showToast('Inspection PDF uploaded.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to upload inspection PDF.', 'error');
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  };

  const moveImage = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next.map((img, i) => ({ ...img, sort_order: i }));
    });
    setIsDirty(true);
  };

  const handleSave = async (publish: boolean) => {
    if (!token) return;
    if (uploadingImages || uploadingPdf) {
      showToast('Please wait for file uploads to complete.', 'info');
      return;
    }
    if (!title.trim() || !brand.trim() || !model.trim() || !pricePkr) {
      showToast('Title, brand, model, and PKR price are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || slugify(`${title} ${city}`),
        brand,
        model: model.trim(),
        variant: variant.trim() || null,
        year: Number(year),
        price_pkr: Number(pricePkr),
        condition,
        status,
        is_featured: isFeatured,
        is_published: publish,
        engine_cc: engineCc ? Number(engineCc) : null,
        mileage_km: Number(mileageKm) || 0,
        fuel_type: fuelType,
        transmission,
        body_type: bodyType,
        color: color.trim() || null,
        city,
        registration_city: registrationCity.trim() || null,
        ownership: ownership.trim() || null,
        assembly: assembly.trim() || null,
        features,
        description: description.trim() || null,
        inspection_score: inspectionScore ? Number(inspectionScore) : null,
        inspection_date: inspectionDate || null,
        inspection_report_url: inspectionReportUrl.trim() || null,
        video_url: videoUrl.trim() || null,
        car_images: images.map((img, i) => ({ ...img, sort_order: i })),
      };

      if (isEdit && id) {
        await adminService.updateCar(token, id, payload);
        showToast(publish ? 'Vehicle updated & published!' : 'Saved as draft.', 'success');
      } else {
        await adminService.createCar(token, payload);
        showToast(publish ? 'New vehicle published!' : 'Vehicle saved as draft.', 'success');
      }
      setIsDirty(false);
      navigate('/admin/cars');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save vehicle.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6" onChangeCapture={() => setIsDirty(true)}>
      {/* Section 1: Basic Info */}
      <section className="p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-4">
        <h2 className="font-serif text-xl font-semibold text-[#F5F2EA]">1. Basic Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#9A978F] mb-1">Listing Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!isEdit) setSlug(slugify(`${e.target.value} ${city}`));
              }}
              placeholder="Toyota Corolla Altis 1.8 Grande 2023"
              className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">URL Slug</label>
            <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Price (PKR) *</label>
            <input type="number" value={pricePkr} onChange={(e) => setPricePkr(e.target.value)} placeholder="8950000" className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Brand *</label>
            <select value={brand} onChange={(e) => setBrand(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
              {CAR_BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Model *</label>
            <input type="text" value={model} onChange={(e) => setModel(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Variant</label>
            <input type="text" value={variant} onChange={(e) => setVariant(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Year *</label>
            <input type="number" value={year} onChange={(e) => setYear(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Condition</label>
            <select value={condition} onChange={(e) => setCondition(e.target.value as CarCondition)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
              <option value="used">Used</option>
              <option value="new">New</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as CarStatus)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="sold">Sold</option>
            </select>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-[#F5F2EA] pt-1">
          <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="rounded bg-[#0B0B0C] border-[#2A2A2E] text-[#C9A24B]" />
          <span>Feature this vehicle on Home Page</span>
        </label>
      </section>

      {/* Section 2: Specifications & Features */}
      <section className="p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-4">
        <h2 className="font-serif text-xl font-semibold text-[#F5F2EA]">2. Specifications &amp; Features</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Mileage (km)</label>
            <input type="number" value={mileageKm} onChange={(e) => setMileageKm(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Engine (cc)</label>
            <input type="number" value={engineCc} onChange={(e) => setEngineCc(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Fuel Type</label>
            <select value={fuelType} onChange={(e) => setFuelType(e.target.value as FuelType)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
              <option value="petrol">Petrol</option>
              <option value="hybrid">Hybrid</option>
              <option value="electric">Electric</option>
              <option value="diesel">Diesel</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Transmission</label>
            <select value={transmission} onChange={(e) => setTransmission(e.target.value as TransmissionType)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
              <option value="automatic">Automatic</option>
              <option value="manual">Manual</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Body Type</label>
            <select value={bodyType} onChange={(e) => setBodyType(e.target.value as BodyType)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
              <option value="sedan">Sedan</option>
              <option value="suv">SUV</option>
              <option value="crossover">Crossover</option>
              <option value="hatchback">Hatchback</option>
              <option value="coupe">Coupe</option>
              <option value="pickup">Pickup</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">City</label>
            <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
              {PAKISTAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Color</label>
            <input type="text" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Registration City</label>
            <input type="text" value={registrationCity} onChange={(e) => setRegistrationCity(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Ownership</label>
            <input type="text" value={ownership} onChange={(e) => setOwnership(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
        </div>

        <div>
          <span className="block text-xs text-[#9A978F] mb-2">Features</span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CAR_FEATURES_CATALOG.map((feat) => (
              <label key={feat} className="flex items-center gap-2 text-xs text-[#F5F2EA]">
                <input
                  type="checkbox"
                  checked={features.includes(feat)}
                  onChange={(e) =>
                    setFeatures((prev) =>
                      e.target.checked ? [...prev, feat] : prev.filter((f) => f !== feat)
                    )
                  }
                />
                <span>{feat}</span>
              </label>
            ))}
          </div>
          <div className="flex gap-2 mt-3">
            <input
              type="text"
              value={customFeature}
              onChange={(e) => setCustomFeature(e.target.value)}
              placeholder="Add custom feature..."
              className="flex-1 h-9 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-xs text-[#F5F2EA]"
            />
            <button
              type="button"
              onClick={() => {
                if (customFeature.trim() && !features.includes(customFeature.trim())) {
                  setFeatures((prev) => [...prev, customFeature.trim()]);
                  setCustomFeature('');
                }
              }}
              className="px-3 h-9 rounded-xl border border-[#C9A24B] text-xs font-semibold text-[#C9A24B]"
            >
              Add
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#9A978F] mb-1">Description</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
        </div>
      </section>

      {/* Section 3: Gallery & Inspection */}
      <section className="p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-4">
        <h2 className="font-serif text-xl font-semibold text-[#F5F2EA]">3. Gallery &amp; Inspection Report</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Inspection Score (0-10)</label>
            <input type="number" step="0.1" min="0" max="10" value={inspectionScore} onChange={(e) => setInspectionScore(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Inspection Date</label>
            <input type="date" value={inspectionDate} onChange={(e) => setInspectionDate(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Walkaround Video URL</label>
            <input type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs text-[#9A978F]">Inspection Report PDF (Max 10 MB)</label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#2A2A2E] bg-[#0B0B0C] cursor-pointer hover:border-[#C9A24B] text-xs text-[#F5F2EA]">
              <span className="material-symbols-outlined text-base text-[#C9A24B]" aria-hidden="true">picture_as_pdf</span>
              <span>{uploadingPdf ? 'Uploading PDF...' : inspectionReportUrl ? 'Replace Inspection PDF' : 'Upload Inspection PDF'}</span>
              <input type="file" accept="application/pdf" onChange={handleInspectionPdfUpload} disabled={uploadingPdf} className="hidden" />
            </label>
            {inspectionReportUrl && (
              <div className="flex items-center gap-2 text-xs">
                <a
                  href={inspectionReportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C9A24B] underline"
                >
                  Preview Uploaded PDF
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setInspectionReportUrl('');
                    setIsDirty(true);
                  }}
                  className="text-[#E5534B]"
                >
                  Remove PDF
                </button>
              </div>
            )}
          </div>
        </div>

        <label className="flex flex-col items-center justify-center p-6 rounded-xl border border-dashed border-[#2A2A2E] bg-[#0B0B0C] cursor-pointer hover:border-[#C9A24B]">
          <span className="material-symbols-outlined text-3xl text-[#C9A24B] mb-1" aria-hidden="true">add_photo_alternate</span>
          <span className="text-xs text-[#F5F2EA]">
            {uploadingImages ? 'Uploading images...' : 'Upload vehicle gallery images (JPG/PNG/WebP)'}
          </span>
          <input type="file" accept="image/*" multiple onChange={handleImageUpload} disabled={uploadingImages} className="hidden" />
        </label>

        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {images.map((img, idx) => (
              <div key={img.id} className="rounded-xl border border-[#2A2A2E] bg-[#0B0B0C] overflow-hidden">
                <img src={img.url} alt={img.alt_text || 'Car preview'} className="w-full aspect-[4/3] object-cover" />
                <div className="p-2 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setImages((prev) => prev.map((p, i) => ({ ...p, is_cover: i === idx })));
                        setIsDirty(true);
                      }}
                      className={img.is_cover ? 'text-[#C9A24B] font-semibold' : 'text-[#9A978F]'}
                    >
                      {img.is_cover ? 'Cover' : 'Set Cover'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImages((prev) =>
                          prev
                            .filter((_, i) => i !== idx)
                            .map((p, i) => ({
                              ...p,
                              sort_order: i,
                              is_cover: prev.some((x, xi) => xi !== idx && x.is_cover) ? p.is_cover : i === 0,
                            }))
                        );
                        setIsDirty(true);
                      }}
                      className="text-[#E5534B]"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-[#2A2A2E]/60 text-[#9A978F]">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveImage(idx, -1)}
                      aria-label={`Move image ${idx + 1} left`}
                      className="disabled:opacity-30 hover:text-[#F5F2EA]"
                    >
                      ← Left
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => moveImage(idx, 1)}
                      aria-label={`Move image ${idx + 1} right`}
                      className="disabled:opacity-30 hover:text-[#F5F2EA]"
                    >
                      Right →
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={saving || uploadingImages || uploadingPdf}
          onClick={() => handleSave(true)}
          className="px-6 py-3 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A] disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Publish Vehicle'}
        </button>
        <button
          type="button"
          disabled={saving || uploadingImages || uploadingPdf}
          onClick={() => handleSave(false)}
          className="px-5 py-3 rounded-xl border border-[#C9A24B] text-[#C9A24B] text-sm font-semibold"
        >
          Save Draft
        </button>
        <button
          type="button"
          onClick={() => (isDirty ? setCancelModalOpen(true) : navigate('/admin/cars'))}
          className="px-5 py-3 rounded-xl border border-[#2A2A2E] text-[#9A978F] text-sm"
        >
          Cancel
        </button>
      </div>

      <Modal open={cancelModalOpen} onClose={() => setCancelModalOpen(false)} title="Discard Unsaved Changes?">
        <div className="space-y-4">
          <p className="text-sm text-[#9A978F]">
            You have unsaved edits on this vehicle listing. Leaving now will discard your changes.
          </p>
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setCancelModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#2A2A2E] text-xs font-semibold text-[#F5F2EA]"
            >
              Keep Editing
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/cars')}
              className="px-4 py-2 rounded-xl bg-[#E5534B] text-[#0B0B0C] text-xs font-semibold"
            >
              Discard Changes
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
