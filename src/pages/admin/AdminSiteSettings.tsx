import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { useToast } from '../../hooks/useToast';
import { adminService, storageService } from '../../services/api';
import { IMG_HERO_BANNER, IMG_SHOWROOM_GALLERY } from '../../config/images';
import type { Banner, SiteSettings } from '../../types/database';

type SettingsTab = 'business' | 'banners' | 'payments' | 'social' | 'security';

export default function AdminSiteSettings() {
  const { token, changePassword, usesEnvPasscode } = useAuth();
  const { refreshBootstrap } = useSiteSettings();
  const { showToast } = useToast();

  const [tab, setTab] = useState<SettingsTab>('business');
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    document.title = 'Site Settings — Elite Motors Admin';
    if (!token) return;
    setLoading(true);
    adminService
      .getSettings(token)
      .then((res) => {
        setSettings(res.site_settings);
        setBanners(res.banners);
      })
      .catch((err: unknown) => showToast(err instanceof Error ? err.message : 'Failed to load settings.', 'error'))
      .finally(() => setLoading(false));
  }, [token, showToast]);

  const handleSaveSettings = async () => {
    if (!token || !settings) return;
    setSaving(true);
    try {
      const res = await adminService.updateSettings(token, settings);
      setSettings(res.site_settings);
      await refreshBootstrap();
      showToast('Site settings saved! Public Contact Us and Footer updated.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBanners = async () => {
    if (!token) return;
    setSaving(true);
    try {
      const ordered = banners.map((b, i) => ({ ...b, sort_order: i + 1 }));
      const res = await adminService.updateBanners(token, ordered);
      setBanners(res.banners);
      await refreshBootstrap();
      showToast('Homepage banners updated.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save banners.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddBanner = () => {
    const idx = banners.length;
    setBanners((prev) => [
      ...prev,
      {
        id: `banner-${Date.now()}`,
        title: 'New Showroom Highlight',
        subtitle: 'Certified inspection & flexible PKR financing',
        image_url: idx % 2 === 0 ? IMG_HERO_BANNER : IMG_SHOWROOM_GALLERY,
        link_url: '/cars',
        sort_order: prev.length + 1,
        is_active: true,
        created_at: new Date().toISOString(),
      },
    ]);
  };

  const handlePasswordChange = async () => {
    if (newPassword.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    try {
      await changePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      showToast('Admin password updated.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Could not change password.', 'error');
    }
  };

  if (loading || !settings) {
    return (
      <div className="p-8 rounded-2xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#9A978F]">
        Loading showroom settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'business', label: 'Business Info' },
            { id: 'banners', label: 'Homepage Banners' },
            { id: 'payments', label: 'Payment Accounts' },
            { id: 'social', label: 'Social & Financing SEO' },
            { id: 'security', label: 'Admin Password' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              tab === t.id
                ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
                : 'bg-[#141416] border-[#2A2A2E] text-[#F5F2EA]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Business Info */}
      {tab === 'business' && (
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Showroom Name</label>
              <input
                type="text"
                value={settings.showroom_name}
                onChange={(e) => setSettings({ ...settings, showroom_name: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Tagline</label>
              <input
                type="text"
                value={settings.tagline || ''}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Contact Phone</label>
              <input
                type="text"
                dir="ltr"
                value={settings.contact_phone || ''}
                onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">WhatsApp Number</label>
              <input
                type="text"
                dir="ltr"
                value={settings.whatsapp_number || ''}
                onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Contact Email</label>
              <input
                type="email"
                dir="ltr"
                value={settings.contact_email || ''}
                onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Showroom Address</label>
              <input
                type="text"
                value={settings.address || ''}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Google Maps Embed URL</label>
              <input
                type="url"
                dir="ltr"
                value={settings.map_url || ''}
                onChange={(e) => setSettings({ ...settings, map_url: e.target.value })}
                placeholder="https://maps.google.com/..."
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Showroom Logo URL or Upload</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={settings.logo_url || ''}
                  onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
                  placeholder="https://... or upload"
                  className="flex-1 h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                />
                <label className="px-3.5 h-11 rounded-xl border border-[#C9A24B] text-xs font-semibold text-[#C9A24B] flex items-center cursor-pointer whitespace-nowrap">
                  Upload Logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const url = await storageService.uploadSiteAsset(file, 'logo');
                        setSettings({ ...settings, logo_url: url });
                        showToast('Logo uploaded. Save settings to apply.', 'success');
                      } catch (err: unknown) {
                        showToast(err instanceof Error ? err.message : 'Logo upload failed.', 'error');
                      } finally {
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#C9A24B] uppercase tracking-wider mb-2">Working Hours</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {settings.working_hours.map((row, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={row.label}
                    onChange={(e) => {
                      const next = [...settings.working_hours];
                      next[idx] = { ...row, label: e.target.value };
                      setSettings({ ...settings, working_hours: next });
                    }}
                    className="flex-1 h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-xs text-[#F5F2EA]"
                  />
                  <input
                    type="text"
                    value={row.hours}
                    onChange={(e) => {
                      const next = [...settings.working_hours];
                      next[idx] = { ...row, hours: e.target.value };
                      setSettings({ ...settings, working_hours: next });
                    }}
                    className="flex-1 h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-xs text-[#F5F2EA]"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveSettings}
            className="px-6 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-bold"
          >
            {saving ? 'Saving...' : 'Save Business Info'}
          </button>
        </div>
      )}

      {/* Tab 2: Banners */}
      {tab === 'banners' && (
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#F5F2EA]">Homepage Banners</h2>
            <button
              type="button"
              onClick={handleAddBanner}
              className="px-4 py-2 rounded-xl border border-[#C9A24B] text-xs font-semibold text-[#C9A24B]"
            >
              + Add Banner
            </button>
          </div>

          <div className="space-y-4">
            {banners.map((b, idx) => (
              <div
                key={b.id}
                className="p-4 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                <div className="md:col-span-3 space-y-2">
                  <img
                    src={b.image_url}
                    alt={b.title || 'Banner'}
                    className="w-full h-24 object-cover rounded-lg border border-[#2A2A2E]"
                  />
                  <label className="block text-center py-1 rounded-lg border border-[#2A2A2E] text-[11px] text-[#C9A24B] cursor-pointer hover:border-[#C9A24B]">
                    Upload Banner Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const url = await storageService.uploadSiteAsset(file, 'banners');
                          const next = [...banners];
                          next[idx] = { ...b, image_url: url };
                          setBanners(next);
                          showToast('Banner image uploaded.', 'success');
                        } catch (err: unknown) {
                          showToast(err instanceof Error ? err.message : 'Banner upload failed.', 'error');
                        } finally {
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="md:col-span-7 space-y-2">
                  <input
                    type="text"
                    value={b.title || ''}
                    onChange={(e) => {
                      const next = [...banners];
                      next[idx] = { ...b, title: e.target.value };
                      setBanners(next);
                    }}
                    placeholder="Banner Title"
                    className="w-full h-9 px-3 rounded-lg bg-[#141416] border border-[#2A2A2E] text-xs text-[#F5F2EA]"
                  />
                  <input
                    type="text"
                    value={b.subtitle || ''}
                    onChange={(e) => {
                      const next = [...banners];
                      next[idx] = { ...b, subtitle: e.target.value };
                      setBanners(next);
                    }}
                    placeholder="Banner Subtitle"
                    className="w-full h-9 px-3 rounded-lg bg-[#141416] border border-[#2A2A2E] text-xs text-[#9A978F]"
                  />
                  <input
                    type="text"
                    value={b.link_url || ''}
                    onChange={(e) => {
                      const next = [...banners];
                      next[idx] = { ...b, link_url: e.target.value };
                      setBanners(next);
                    }}
                    placeholder="/cars?condition=new"
                    className="w-full h-9 px-3 rounded-lg bg-[#141416] border border-[#2A2A2E] text-xs text-[#C9A24B]"
                  />
                </div>
                <div className="md:col-span-2 flex md:flex-col items-center justify-end gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-[#F5F2EA] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={b.is_active}
                      onChange={(e) => {
                        const next = [...banners];
                        next[idx] = { ...b, is_active: e.target.checked };
                        setBanners(next);
                      }}
                      className="accent-[#C9A24B]"
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() => setBanners((prev) => prev.filter((x) => x.id !== b.id))}
                    className="px-3 py-1 rounded-lg border border-[#E5534B]/40 text-xs text-[#E5534B]"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveBanners}
            className="px-6 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-bold"
          >
            {saving ? 'Saving...' : 'Save Banners'}
          </button>
        </div>
      )}

      {/* Tab 3: Payment Accounts */}
      {tab === 'payments' && (
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">JazzCash Merchant / Account</label>
              <input
                type="text"
                value={settings.jazzcash_account || ''}
                onChange={(e) => setSettings({ ...settings, jazzcash_account: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Easypaisa Merchant / Account</label>
              <input
                type="text"
                value={settings.easypaisa_account || ''}
                onChange={(e) => setSettings({ ...settings, easypaisa_account: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Token Reservation Amount (PKR)</label>
              <input
                type="number"
                value={settings.token_amount_pkr}
                onChange={(e) => setSettings({ ...settings, token_amount_pkr: Number(e.target.value) || 50000 })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Refund Window (Hours)</label>
              <input
                type="number"
                value={settings.token_refund_hours}
                onChange={(e) => setSettings({ ...settings, token_refund_hours: Number(e.target.value) || 48 })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9A978F] mb-1.5">Token Refund Policy Text</label>
            <textarea
              rows={3}
              value={settings.refund_policy_text || ''}
              onChange={(e) => setSettings({ ...settings, refund_policy_text: e.target.value })}
              className="w-full p-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveSettings}
            className="px-6 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-bold"
          >
            {saving ? 'Saving...' : 'Save Payment Settings'}
          </button>
        </div>
      )}

      {/* Tab 4: Social, Default Rate & SEO */}
      {tab === 'social' && (
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Default EMI Annual Interest Rate (%)</label>
              <input
                type="number"
                step="0.5"
                value={settings.default_interest_rate}
                onChange={(e) => setSettings({ ...settings, default_interest_rate: Number(e.target.value) || 18 })}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Instagram URL</label>
              <input
                type="url"
                value={settings.social_links?.instagram || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    social_links: { ...settings.social_links, instagram: e.target.value },
                  })
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Facebook URL</label>
              <input
                type="url"
                value={settings.social_links?.facebook || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    social_links: { ...settings.social_links, facebook: e.target.value },
                  })
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">YouTube URL</label>
              <input
                type="url"
                value={settings.social_links?.youtube || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    social_links: { ...settings.social_links, youtube: e.target.value },
                  })
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">TikTok URL</label>
              <input
                type="url"
                value={settings.social_links?.tiktok || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    social_links: { ...settings.social_links, tiktok: e.target.value },
                  })
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9A978F] mb-1.5">SEO Site Title</label>
            <input
              type="text"
              value={settings.seo_title || ''}
              onChange={(e) => setSettings({ ...settings, seo_title: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1.5">SEO Meta Description</label>
            <textarea
              rows={2}
              value={settings.seo_description || ''}
              onChange={(e) => setSettings({ ...settings, seo_description: e.target.value })}
              className="w-full p-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveSettings}
            className="px-6 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-bold"
          >
            {saving ? 'Saving...' : 'Save Social & SEO'}
          </button>
        </div>
      )}

      {/* Tab 5: Admin Password */}
      {tab === 'security' && (
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-6 max-w-lg space-y-4">
          <h2 className="font-serif text-lg font-semibold text-[#F5F2EA]">Update Owner Admin Password</h2>
          {usesEnvPasscode ? (
            <p className="text-xs text-[#9A978F] leading-relaxed">
              Owner login is currently managed via the <code className="text-[#C9A24B]">ADMIN_PASSCODE</code> environment
              secret. Update it from Settings &gt; Secrets to rotate the passcode.
            </p>
          ) : (
            <>
              <div>
                <label className="block text-xs text-[#9A978F] mb-1.5">New Password (min 6 characters)</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9A978F] mb-1.5">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                />
              </div>
              <button
                type="button"
                onClick={handlePasswordChange}
                className="px-6 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-bold"
              >
                Update Password
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
