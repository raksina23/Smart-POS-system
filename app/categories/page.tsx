"use client";
import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { supabase } from "../lib/supabase";
import { useI18n } from "../lib/i18n";
import { TKey } from "../lib/dictionaries";
import AdminGuard from "../components/AdminGuard";

interface Category {
  id: string;
  name: string;
  shelf_life_days: number | null;
  discount_percent: number;
}

type ErrorMessage = {
  key: TKey;
  vars?: Record<string, string | number>;
};

function CategoriesPageContent() {
  const { t } = useI18n();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newDays, setNewDays] = useState("");
  const [newDiscount, setNewDiscount] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<ErrorMessage | null>(null);

  const fetchCategories = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      setError({ key: "categories.loadError", vars: { message: error.message } });
    } else {
      setCategories(data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const updateShelfLife = async (id: string, value: string) => {
    setSavingId(id);
    const days = value.trim() === "" ? null : Number(value);

    const { error } = await supabase
      .from("categories")
      .update({ shelf_life_days: days })
      .eq("id", id);

    setSavingId(null);

    if (error) {
      alert(t("categories.saveError", { message: error.message }));
      return;
    }

    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, shelf_life_days: days } : c))
    );
  };

  const updateDiscountPercent = async (id: string, value: string) => {
    setSavingId(id);
    const percent = value.trim() === "" ? 0 : Number(value);

    if (isNaN(percent) || percent < 0 || percent > 100) {
      setSavingId(null);
      alert(t("categories.invalidDiscount"));
      return;
    }

    const { error } = await supabase
      .from("categories")
      .update({ discount_percent: percent })
      .eq("id", id);

    setSavingId(null);

    if (error) {
      alert(t("categories.saveError", { message: error.message }));
      return;
    }

    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, discount_percent: percent } : c))
    );
  };

  const handleAddCategory = async () => {
    setError(null);
    if (!newName.trim()) {
      setError({ key: "categories.nameRequired" });
      return;
    }

    const discountValue = newDiscount.trim() === "" ? 0 : Number(newDiscount);
    if (isNaN(discountValue) || discountValue < 0 || discountValue > 100) {
      setError({ key: "categories.discountRangeError" });
      return;
    }

    setAdding(true);
    const { data, error } = await supabase
      .from("categories")
      .insert({
        name: newName.trim(),
        shelf_life_days: newDays.trim() === "" ? null : Number(newDays),
        discount_percent: discountValue,
      })
      .select()
      .single();

    setAdding(false);

    if (error) {
      setError({ key: "categories.addError", vars: { message: error.message } });
      return;
    }

    setCategories((prev) =>
      [...prev, data].sort((a, b) => a.name.localeCompare(b.name))
    );
    setNewName("");
    setNewDays("");
    setNewDiscount("");
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!confirm(t("categories.confirmDelete", { name }))) return;

    const { error } = await supabase.from("categories").delete().eq("id", id);

    if (error) {
      alert(t("categories.deleteError", { message: error.message }));
      return;
    }

    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar role="Admin" />
      <div className="max-w-2xl mx-auto p-4 md:p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-1">
          {t("categories.title")}
        </h1>
        <p className="text-sm text-gray-500 mb-6">
          {t("categories.description")}
        </p>

        {/* เพิ่มหมวดหมู่ใหม่ */}
        <div className="bg-white rounded-xl border border-gray-100 p-4 mb-6 space-y-3">
          <h2 className="text-sm font-bold text-gray-600">
            {t("categories.addSectionTitle")}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-[1fr_120px_100px_auto] gap-3">
            <input
              type="text"
              placeholder={t("categories.namePlaceholder")}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
            />
            <input
              type="number"
              placeholder={t("categories.shelfLifePlaceholder")}
              min="0"
              value={newDays}
              onChange={(e) => setNewDays(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm tabular-nums"
            />
            <input
              type="number"
              placeholder={t("categories.discountPlaceholder")}
              min="0"
              max="100"
              value={newDiscount}
              onChange={(e) => setNewDiscount(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm tabular-nums"
            />
            <button
              onClick={handleAddCategory}
              disabled={adding}
              className="bg-blue-600 text-white font-bold px-5 py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 whitespace-nowrap text-sm"
            >
              {adding ? t("categories.adding") : t("categories.addButton")}
            </button>
          </div>
          {error && (
            <p className="text-red-500 text-xs">{t(error.key, error.vars)}</p>
          )}
          <p className="text-xs text-gray-400">
            {t("categories.addHint")}
          </p>
        </div>

        {/* รายการหมวดหมู่ */}
        {loading ? (
          <p className="text-center text-gray-400 py-10">{t("common.loading")}</p>
        ) : categories.length === 0 ? (
          <p className="text-center text-gray-400 py-10">{t("categories.empty")}</p>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-100 overflow-hidden">
            <div className="hidden md:flex items-center gap-3 px-4 py-2.5 bg-gray-50 text-xs font-semibold text-gray-500">
              <span className="flex-1">{t("categories.colCategory")}</span>
              <span className="w-28 text-right">{t("categories.colShelfLife")}</span>
              <span className="w-24 text-right">{t("categories.colDiscount")}</span>
              <span className="w-20"></span>
            </div>

            {categories.map((cat) => (
              <div key={cat.id} className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 p-4">
                <span className="flex-1 font-medium text-gray-800 text-sm">{cat.name}</span>

                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-400 md:hidden">
                    {t("categories.mobileShelfLifeLabel")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder={t("categories.notSetPlaceholder")}
                    defaultValue={cat.shelf_life_days ?? ""}
                    onBlur={(e) => updateShelfLife(cat.id, e.target.value)}
                    className="w-24 md:w-28 px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-right tabular-nums focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <span className="text-xs text-gray-400 md:hidden">
                    {t("categories.unitDays")}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-400 md:hidden">
                    {t("categories.mobileDiscountLabel")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    defaultValue={cat.discount_percent ?? 0}
                    onBlur={(e) => updateDiscountPercent(cat.id, e.target.value)}
                    className="w-20 md:w-24 px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-right tabular-nums focus:ring-2 focus:ring-pink-400 outline-none"
                  />
                  <span className="text-xs text-gray-400">%</span>
                </div>

                <div className="flex items-center justify-end gap-2 md:w-20">
                  {savingId === cat.id && (
                    <span className="text-xs text-blue-500 whitespace-nowrap">
                      {t("categories.savingShort")}
                    </span>
                  )}
                  <button
                    onClick={() => handleDeleteCategory(cat.id, cat.name)}
                    className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg text-xs font-medium px-2.5 py-1.5 transition"
                  >
                    {t("categories.delete")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Admin-only page (NFR-08): check the role before showing the page.
export default function CategoriesPage() {
  return (
    <AdminGuard>
      <CategoriesPageContent />
    </AdminGuard>
  );
}
