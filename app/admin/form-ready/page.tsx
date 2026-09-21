"use client";

import React, { useEffect, useState } from "react";
import { Check, FileText, Save, Sparkles } from "lucide-react";

import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";
import { useLang } from "../../lib/lang";
import {
  DEFAULT_READY_FORM,
  ReadyFormConfig,
  getReadyFormConfig,
  saveReadyFormConfig,
} from "../../lib/ready-form";

const cloneConfig = (config: ReadyFormConfig): ReadyFormConfig =>
  JSON.parse(JSON.stringify(config));

export default function ReadyFormPage() {
  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Ready Form",
      pageTitle: "Manajemen Ready Form",
      pageSubtitle:
        "Kelola opsi Ready Form yang sudah tersedia untuk customer. Tidak ada penambahan form baru di halaman ini.",
      loadingData: "Memuat data dari database...",
      cardTitle: "Card",
      cardSubtitle:
        "Customer tetap dapat memilih tambah Card atau tanpa Card.",
      cardPriceLabel: "Harga Card",
      cardHelper:
        "Admin hanya dapat mengubah harga tambahan Card. Pilihan Card tetap tersedia di Product Detail.",
      notesTitle: "Notes",
      notesSubtitle: "Textarea untuk catatan tambahan dari customer.",
      notesHelper:
        "Admin tidak mengisi isi Notes. Customer yang mengisi textarea ini pada Product Detail, dan sifatnya opsional.",
      saving: "Menyimpan...",
      saved: "Tersimpan",
      saveChanges: "Simpan Perubahan",
      errorSavePrefix: "Gagal menyimpan perubahan: ",
    },
    en: {
      navbarTitle: "Ready Form",
      pageTitle: "Ready Form Management",
      pageSubtitle:
        "Manage the Ready Form options already available to customers. No new forms can be added on this page.",
      loadingData: "Loading data from database...",
      cardTitle: "Card",
      cardSubtitle:
        "Customers can still choose to add a Card or go without one.",
      cardPriceLabel: "Card Price",
      cardHelper:
        "Admins can only change the additional Card price. Card options remain available in Product Detail.",
      notesTitle: "Notes",
      notesSubtitle: "Textarea for additional notes from the customer.",
      notesHelper:
        "Admins do not fill in the Notes content. The customer fills this textarea on Product Detail, and it is optional.",
      saving: "Saving...",
      saved: "Saved",
      saveChanges: "Save Changes",
      errorSavePrefix: "Failed to save changes: ",
    },
  };

  const t = dict[lang];

  const [activeMenu, setActiveMenu] = useState("form-ready");
  const [config, setConfig] = useState<ReadyFormConfig>(
    cloneConfig(DEFAULT_READY_FORM),
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const remoteConfig = await getReadyFormConfig();
      setConfig(remoteConfig);
      setLoading(false);
    }
    load();
  }, []);

  const saveConfig = async () => {
    setSaving(true);
    const { error } = await saveReadyFormConfig({ cardPrice: config.cardPrice });
    setSaving(false);

    if (error) {
      alert(t.errorSavePrefix + error);
      return;
    }

    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#FFFBEF] text-[#2a2a2a] font-poppins flex flex-col md:flex-row overflow-hidden">
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title={t.navbarTitle} />
        </div>

        <main className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            <div className="mb-7">
              <h2 className="font-cormorant-garamond text-4xl font-normal text-[#5A121D]">
                {t.pageTitle}
              </h2>
              <p className="text-xs text-[#2a2a2a] mt-1 max-w-2xl">
                {t.pageSubtitle}
              </p>
            </div>

            {loading ? (
              <div className="py-16 text-center text-xs text-[#2a2a2a]">
                {t.loadingData}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* CARD */}
                  <section className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="w-10 h-10 rounded-xl bg-[#D8B4B4]/40 flex items-center justify-center text-[#5A121D]">
                        <Sparkles size={18} />
                      </div>
                      <div>
                        <h2 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                          {t.cardTitle}
                        </h2>
                        <p className="text-[10px] text-[#2a2a2a]">
                          {t.cardSubtitle}
                        </p>
                      </div>
                    </div>

                    <label className="text-[10px] font-medium text-[#2a2a2a]">
                      {t.cardPriceLabel}
                      <input
                        type="number"
                        min={0}
                        value={config.cardPrice}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            cardPrice: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] px-3 py-2.5 text-xs text-[#2a2a2a] outline-none focus:border-[#5A121D]/50"
                      />
                    </label>
                    <p className="text-[10px] text-[#2a2a2a] mt-2">
                      {t.cardHelper}
                    </p>
                  </section>

                  {/* NOTES */}
                  <section className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="w-10 h-10 rounded-xl bg-[#D8B4B4]/40 flex items-center justify-center text-[#5A121D]">
                        <FileText size={18} />
                      </div>
                      <div>
                        <h2 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                          {t.notesTitle}
                        </h2>
                        <p className="text-[10px] text-[#2a2a2a]">
                          {t.notesSubtitle}
                        </p>
                      </div>
                    </div>

                    <textarea
                      rows={4}
                      disabled
                      value="Notes (optional)"
                      className="w-full rounded-xl border border-[#E8E2D5] bg-[#FFFBEF]/70 px-3 py-2.5 text-xs text-[#2a2a2a] resize-none cursor-not-allowed"
                    />
                    <p className="text-[10px] text-[#2a2a2a] mt-2">
                      {t.notesHelper}
                    </p>
                  </section>
                </div>

                <div className="flex justify-end mt-6">
                  <button
                    type="button"
                    onClick={saveConfig}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-full bg-[#5A121D] px-6 py-3 text-xs font-semibold text-white shadow-sm hover:bg-[#3d0b13] transition cursor-pointer disabled:opacity-60"
                  >
                    {saved ? <Check size={15} /> : <Save size={15} />}
                    {saving ? t.saving : saved ? t.saved : t.saveChanges}
                  </button>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}