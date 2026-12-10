import React, { useState } from 'react';
import {
  Flame,
  Zap,
  Clock,
  Gauge,
  Info,
  HelpCircle,
  Save,
  Check,
  Plus,
  Trash2,
  Sliders,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { COOKING_EQUIPMENTS } from '../data/initialData';
import { CookingMethod, UserAppliance, UserEnergySettings } from '../types';
import { calculateCookingCost, KWH_PER_THERM } from '../utils/calculator';
import { useI18n } from '../i18n/I18nContext';

interface CookingEnergyCalculatorProps {
  energySettings: UserEnergySettings;
  onUpdateEnergySettings: (newSettings: UserEnergySettings) => void;
}

export const CookingEnergyCalculator: React.FC<CookingEnergyCalculatorProps> = ({
  energySettings,
  onUpdateEnergySettings,
}) => {
  const { t, formatFromEur } = useI18n();
  const [selectedMethod, setSelectedMethod] = useState<string>('oven_electric');
  const [durationHours, setDurationHours] = useState<number>(1);
  const [durationMinutes, setDurationMinutes] = useState<number>(15); // Default 1h15 (75 min)
  
  // Appliance parameters
  const [appliancePowerWatts, setAppliancePowerWatts] = useState<number>(2000);
  const [gasConsumptionKw, setGasConsumptionKw] = useState<number>(2.2);

  // User-defined energy prices (2026 French EDF / CRE defaults)
  const [electricityRate, setElectricityRate] = useState<number>(
    energySettings.electricityPricePerKwh || 0.2001
  );
  const [gasUnit, setGasUnit] = useState<'kwh' | 'therm'>(
    energySettings.gasPricingUnit || 'kwh'
  );
  const [gasRateKwh, setGasRateKwh] = useState<number>(
    energySettings.gasPricePerKwh || 0.2016
  );
  const [gasRateTherm, setGasRateTherm] = useState<number>(
    energySettings.gasPricePerTherm ||
      Math.round((energySettings.gasPricePerKwh || 0.2016) * KWH_PER_THERM * 100) / 100
  );

  // Custom appliances manager
  const [customAppliances, setCustomAppliances] = useState<UserAppliance[]>(
    energySettings.customAppliances || [
      {
        id: 'custom_airfryer_ninja',
        name: 'Mon Air Fryer Ninja DualZone',
        category: 'air_fryer',
        energyType: 'electricity',
        powerWatts: 1750,
        description: 'Cuisson rapide pulsée 1 750 W',
        isCustom: true,
      },
    ]
  );
  const [isAddingAppliance, setIsAddingAppliance] = useState<boolean>(false);
  const [newAppName, setNewAppName] = useState<string>('');
  const [newAppType, setNewAppType] = useState<'electricity' | 'gas'>('electricity');
  const [newAppWatts, setNewAppWatts] = useState<number>(1800);
  const [newAppGasKw, setNewAppGasKw] = useState<number>(2.5);

  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  // Total duration in minutes
  const totalDurationMinutes = Math.max(1, durationHours * 60 + durationMinutes);

  // Determine active appliance details
  const activeCustom = customAppliances.find((a) => a.id === selectedMethod);
  const activePredefined = COOKING_EQUIPMENTS.find((e) => e.id === selectedMethod);
  const currentEnergyType = activeCustom?.energyType || activePredefined?.energyType || 'electricity';

  // Handle switching appliance
  const handleApplianceSelect = (id: string) => {
    setSelectedMethod(id);
    const custom = customAppliances.find((a) => a.id === id);
    if (custom) {
      if (custom.energyType === 'electricity' && custom.powerWatts) {
        setAppliancePowerWatts(custom.powerWatts);
      } else if (custom.energyType === 'gas' && custom.gasConsumptionKw) {
        setGasConsumptionKw(custom.gasConsumptionKw);
      }
      return;
    }
    const predefined = COOKING_EQUIPMENTS.find((e) => e.id === id);
    if (predefined) {
      if (predefined.energyType === 'gas') {
        setGasConsumptionKw(predefined.defaultPowerWatts / 1000);
      } else {
        setAppliancePowerWatts(predefined.defaultPowerWatts);
      }
    }
  };

  // Gas unit toggle handler
  const handleGasUnitChange = (unit: 'kwh' | 'therm') => {
    setGasUnit(unit);
    if (unit === 'therm') {
      setGasRateTherm(Math.round(gasRateKwh * KWH_PER_THERM * 100) / 100);
    } else {
      setGasRateKwh(Math.round((gasRateTherm / KWH_PER_THERM) * 10000) / 10000);
    }
  };

  // Build current simulation settings
  const simulationSettings: UserEnergySettings = {
    electricityPricePerKwh: electricityRate,
    gasPricePerKwh: gasUnit === 'therm' ? gasRateTherm / KWH_PER_THERM : gasRateKwh,
    gasPricingUnit: gasUnit,
    gasPricePerTherm: gasUnit === 'therm' ? gasRateTherm : gasRateKwh * KWH_PER_THERM,
    preferredEquipments: energySettings.preferredEquipments,
    customAppliances,
  };

  const effectiveWatts =
    currentEnergyType === 'gas' ? gasConsumptionKw * 1000 : appliancePowerWatts;

  const costResult = calculateCookingCost(
    selectedMethod,
    totalDurationMinutes,
    simulationSettings,
    effectiveWatts,
    currentEnergyType === 'none' ? undefined : currentEnergyType
  );

  // Add custom appliance
  const handleAddCustomAppliance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAppName.trim()) return;

    const newApp: UserAppliance = {
      id: `custom_${Date.now()}`,
      name: newAppName.trim(),
      category: 'other',
      energyType: newAppType,
      powerWatts: newAppType === 'electricity' ? Number(newAppWatts) : undefined,
      gasConsumptionKw: newAppType === 'gas' ? Number(newAppGasKw) : undefined,
      description:
        newAppType === 'electricity'
          ? `${newAppWatts} W • Électrique personnalisé`
          : `${newAppGasKw} kW • Brûleur / four gaz`,
      isCustom: true,
    };

    const updated = [...customAppliances, newApp];
    setCustomAppliances(updated);
    setSelectedMethod(newApp.id);
    if (newApp.energyType === 'electricity') {
      setAppliancePowerWatts(newAppWatts);
    } else {
      setGasConsumptionKw(newAppGasKw);
    }
    setNewAppName('');
    setIsAddingAppliance(false);

    onUpdateEnergySettings({
      ...energySettings,
      customAppliances: updated,
    });
  };

  const handleDeleteCustomAppliance = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customAppliances.filter((a) => a.id !== id);
    setCustomAppliances(updated);
    if (selectedMethod === id) {
      setSelectedMethod('oven_electric');
      setAppliancePowerWatts(2000);
    }
    onUpdateEnergySettings({
      ...energySettings,
      customAppliances: updated,
    });
  };

  const handleSaveAllSettings = () => {
    onUpdateEnergySettings({
      ...energySettings,
      electricityPricePerKwh: electricityRate,
      gasPricePerKwh: gasUnit === 'therm' ? gasRateTherm / KWH_PER_THERM : gasRateKwh,
      gasPricingUnit: gasUnit,
      gasPricePerTherm: gasRateTherm,
      customAppliances,
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider">
            <Flame className="w-3.5 h-3.5 text-amber-600" />
            {t('nav.energy')}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-stone-900">
            {t('energy.title')}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
            {t('energy.subtitle')}
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 max-w-sm shrink-0">
          <div className="flex items-center gap-1.5 font-bold mb-0.5">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            Calcul physique réaliste (thermostat inclus)
          </div>
          <p className="text-[11px] text-amber-700 leading-snug">
            Formule : Puissance crête (kW) × Facteur de charge réel (%) × Durée (h) × Tarif (€/kWh ou €/therm).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Simulator Card (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <Gauge className="w-5 h-5 text-emerald-600" />
              1. Choisissez ou configurez votre appareil
            </h2>

            <button
              type="button"
              onClick={() => setIsAddingAppliance(!isAddingAppliance)}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter un appareil personnel
            </button>
          </div>

          {/* Add custom appliance inline form */}
          {isAddingAppliance && (
            <form
              onSubmit={handleAddCustomAppliance}
              className="p-4 bg-emerald-50/70 border border-emerald-300 rounded-2xl space-y-3 animate-in fade-in duration-200 text-xs"
            >
              <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                Enregistrer un appareil de votre cuisine
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="font-semibold text-stone-700 block mb-1">
                    Nom de l'appareil
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Four Whirlpool 6th Sense"
                    value={newAppName}
                    onChange={(e) => setNewAppName(e.target.value)}
                    className="w-full p-2 rounded-xl border border-stone-300 bg-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-stone-700 block mb-1">
                    Énergie
                  </label>
                  <select
                    value={newAppType}
                    onChange={(e: any) => setNewAppType(e.target.value)}
                    className="w-full p-2 rounded-xl border border-stone-300 bg-white font-medium"
                  >
                    <option value="electricity">Électricité (Watts)</option>
                    <option value="gas">Gaz naturel (kW / therms)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-stone-700 block mb-1">
                    {newAppType === 'electricity'
                      ? 'Puissance (Watts)'
                      : 'Consommation gaz (kW)'}
                  </label>
                  {newAppType === 'electricity' ? (
                    <input
                      type="number"
                      min={100}
                      max={5000}
                      step={50}
                      value={newAppWatts}
                      onChange={(e) => setNewAppWatts(Number(e.target.value))}
                      className="w-full p-2 rounded-xl border border-stone-300 bg-white font-bold"
                    />
                  ) : (
                    <input
                      type="number"
                      min={0.5}
                      max={10}
                      step={0.1}
                      value={newAppGasKw}
                      onChange={(e) => setNewAppGasKw(Number(e.target.value))}
                      className="w-full p-2 rounded-xl border border-stone-300 bg-white font-bold"
                    />
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddingAppliance(false)}
                  className="px-3 py-1.5 rounded-lg text-stone-600 hover:bg-stone-200 font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs"
                >
                  Enregistrer l'appareil
                </button>
              </div>
            </form>
          )}

          {/* Equipment Grid */}
          <div className="space-y-3">
            {/* Custom devices */}
            {customAppliances.length > 0 && (
              <div>
                <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  Vos appareils personnalisés
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {customAppliances.map((app) => {
                    const isSelected = selectedMethod === app.id;
                    return (
                      <div
                        key={app.id}
                        onClick={() => handleApplianceSelect(app.id)}
                        className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 ring-2 ring-emerald-500/50'
                            : 'border-stone-200 hover:border-stone-300 bg-stone-50/50 text-stone-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {app.energyType === 'electricity' ? (
                            <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                          ) : (
                            <Flame className="w-4 h-4 text-orange-500 shrink-0" />
                          )}
                          <div>
                            <div className="font-bold text-xs">{app.name}</div>
                            <div className="text-[11px] text-stone-500">
                              {app.energyType === 'electricity'
                                ? `${app.powerWatts} W`
                                : `${app.gasConsumptionKw} kW gaz`}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteCustomAppliance(app.id, e)}
                          className="text-stone-400 hover:text-red-500 p-1"
                          title="Supprimer cet appareil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Standard Catalog equipments */}
            <div>
              <div className="text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-2">
                Appareils standards du catalogue
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {COOKING_EQUIPMENTS.map((equip) => {
                  const isSelected = selectedMethod === equip.id;
                  return (
                    <button
                      key={equip.id}
                      type="button"
                      onClick={() => handleApplianceSelect(equip.id)}
                      className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/50'
                          : 'border-stone-200 hover:border-stone-300 bg-white text-stone-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs">{equip.label}</span>
                          {equip.energyType === 'electricity' ? (
                            <Zap className="w-3.5 h-3.5 text-amber-500" />
                          ) : equip.energyType === 'gas' ? (
                            <Flame className="w-3.5 h-3.5 text-orange-500" />
                          ) : null}
                        </div>
                        <p className="text-[10px] text-stone-500 mt-1 line-clamp-1">
                          {equip.description}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold text-stone-600 mt-2">
                        {equip.defaultPowerWatts > 0
                          ? `${equip.defaultPowerWatts} W`
                          : '0 W'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Cooking Duration Input */}
          <div className="space-y-3 pt-3 border-t border-stone-100">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-600" />
                2. Durée de cuisson effective
              </label>
              <div className="text-sm font-bold text-stone-900 bg-stone-100 px-3 py-1 rounded-xl">
                {durationHours > 0 ? `${durationHours} h ` : ''}
                {durationMinutes.toString().padStart(2, '0')} min
                <span className="text-xs font-normal text-stone-500 ml-1.5">
                  ({totalDurationMinutes} minutes)
                </span>
              </div>
            </div>

            {/* Slider */}
            <input
              type="range"
              min={5}
              max={180}
              step={5}
              value={totalDurationMinutes}
              onChange={(e) => {
                const total = Number(e.target.value);
                setDurationHours(Math.floor(total / 60));
                setDurationMinutes(total % 60);
              }}
              className="w-full accent-emerald-600 cursor-pointer"
            />

            {/* Direct inputs for precision */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                  Heures
                </label>
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={durationHours}
                  onChange={(e) => setDurationHours(Math.max(0, Number(e.target.value)))}
                  className="w-full text-xs font-bold p-2 rounded-xl border border-stone-200 bg-stone-50"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                  Minutes
                </label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.max(0, Math.min(59, Number(e.target.value))))}
                  className="w-full text-xs font-bold p-2 rounded-xl border border-stone-200 bg-stone-50"
                />
              </div>

              {/* Live Wattage / Gas Consumption tweak */}
              {currentEnergyType === 'electricity' ? (
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                    Puissance active de l'appareil (Watts)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={100}
                      max={4500}
                      step={100}
                      value={appliancePowerWatts}
                      onChange={(e) => setAppliancePowerWatts(Number(e.target.value))}
                      className="w-full text-xs font-bold p-2 rounded-xl border border-stone-200 bg-stone-50"
                    />
                    <span className="text-xs font-bold text-stone-500">W</span>
                  </div>
                </div>
              ) : (
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                    Consommation gaz active (kW)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0.5}
                      max={8.0}
                      step={0.1}
                      value={gasConsumptionKw}
                      onChange={(e) => setGasConsumptionKw(Number(e.target.value))}
                      className="w-full text-xs font-bold p-2 rounded-xl border border-stone-200 bg-stone-50"
                    />
                    <span className="text-xs font-bold text-stone-500">kW</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 3. Real-Time Calculation Banner */}
          <div className="bg-gradient-to-br from-stone-900 to-stone-800 text-white rounded-2xl p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400" />
                Coût de cuisson calculé
              </span>
              <span className="text-xs text-stone-300 font-semibold px-2 py-0.5 bg-white/10 rounded-lg">
                {costResult.equipmentLabel}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-black text-white">
                  {formatFromEur(costResult.estimatedCost)}
                </span>
                <span className="text-xs text-stone-300">
                  d'énergie dépensée pour cette cuisson
                </span>
              </div>

              <div className="text-right text-xs text-stone-300">
                <span className="font-bold text-amber-300 text-sm block">
                  {costResult.totalKwh.toFixed(2)} kWh
                </span>
                {costResult.totalTherms && (
                  <span className="text-[11px] text-stone-400">
                    ≈ {costResult.totalTherms.toFixed(3)} therms
                  </span>
                )}
              </div>
            </div>

            {/* Formula Breakdown */}
            <div className="p-3.5 rounded-xl bg-white/10 border border-white/10 text-xs font-mono text-stone-200 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-400 font-sans font-bold">
                <span>Formule de calcul transparente :</span>
                {costResult.loadFactor > 0 && costResult.loadFactor < 1 && (
                  <span className="text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-md font-semibold">
                    Régulation thermostat : {Math.round(costResult.loadFactor * 100)}% (~{costResult.effectivePowerKw.toFixed(2)} kW moyen)
                  </span>
                )}
              </div>
              <div className="leading-relaxed text-amber-200">{costResult.formulaDescription}</div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Tariffs Configuration & Alternative Comparisons */}
        <div className="space-y-6">
          {/* User Energy Prices Configuration */}
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-stone-900 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-emerald-600" />
                Vos tarifs d'énergie
              </span>
              <span title="Personnalisez selon vos factures réelles" className="cursor-help">
                <HelpCircle className="w-4 h-4 text-stone-400" />
              </span>
            </h3>

            {/* Electricity Rate Input */}
            <div>
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="font-semibold text-stone-700 flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  Électricité (€ / kWh)
                </span>
                <span className="font-bold text-stone-900">
                  {electricityRate.toFixed(4)} €
                </span>
              </div>
              <input
                type="number"
                step="0.005"
                min="0.05"
                max="0.80"
                value={electricityRate}
                onChange={(e) => setElectricityRate(parseFloat(e.target.value) || 0)}
                className="w-full text-xs font-bold p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              />
              <div className="flex flex-wrap justify-between gap-1 text-[10px] text-stone-500 mt-1.5">
                <button
                  type="button"
                  onClick={() => setElectricityRate(0.2001)}
                  className="hover:text-emerald-700 underline"
                >
                  Base EDF (0,2001 €)
                </button>
                <button
                  type="button"
                  onClick={() => setElectricityRate(0.2142)}
                  className="hover:text-emerald-700 underline"
                >
                  HP (0,2142 €)
                </button>
                <button
                  type="button"
                  onClick={() => setElectricityRate(0.1589)}
                  className="hover:text-emerald-700 underline"
                >
                  HC (0,1589 €)
                </button>
              </div>
            </div>

            {/* Gas Rate Input with kWh / Therm Toggle */}
            <div className="pt-2 border-t border-stone-100">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-stone-700 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  Gaz naturel
                </span>

                {/* Unit Switcher */}
                <div className="flex items-center rounded-lg border border-stone-200 bg-stone-100 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => handleGasUnitChange('kwh')}
                    className={`px-2 py-0.5 rounded-md transition ${
                      gasUnit === 'kwh'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    € / kWh
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGasUnitChange('therm')}
                    className={`px-2 py-0.5 rounded-md transition ${
                      gasUnit === 'therm'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    € / therm
                  </button>
                </div>
              </div>

              {gasUnit === 'kwh' ? (
                <div>
                  <input
                    type="number"
                    step="0.005"
                    min="0.02"
                    max="0.40"
                    value={gasRateKwh}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      setGasRateKwh(val);
                      setGasRateTherm(Math.round(val * KWH_PER_THERM * 100) / 100);
                    }}
                    className="w-full text-xs font-bold p-2.5 rounded-xl border border-stone-200 bg-stone-50"
                  />
                  <div className="flex flex-wrap justify-between gap-1 text-[10px] text-stone-500 mt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setGasRateKwh(0.2016);
                        setGasRateTherm(Math.round(0.2016 * KWH_PER_THERM * 100) / 100);
                      }}
                      className="hover:text-emerald-700 underline"
                    >
                      CRE Cuisson (0,2016 €)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGasRateKwh(0.115);
                        setGasRateTherm(Math.round(0.115 * KWH_PER_THERM * 100) / 100);
                      }}
                      className="hover:text-emerald-700 underline"
                    >
                      Gaz + Chauffage (0,1150 €)
                    </button>
                  </div>
                  <span className="text-[10px] text-stone-400 mt-1 block">
                    Prix repère CRE 2026 : ~0,2016 € / kWh en cuisson seule (~0,115 € si chauffage gaz).
                  </span>
                </div>
              ) : (
                <div>
                  <input
                    type="number"
                    step="0.05"
                    min="0.5"
                    max="10.0"
                    value={gasRateTherm}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      setGasRateTherm(val);
                      setGasRateKwh(Math.round((val / KWH_PER_THERM) * 10000) / 10000);
                    }}
                    className="w-full text-xs font-bold p-2.5 rounded-xl border border-stone-200 bg-stone-50"
                  />
                  <span className="text-[10px] text-stone-400 mt-1 block">
                    1 therm = 29,3 kWh thermique (~5,91 € / therm cuisson seule CRE 2026)
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={handleSaveAllSettings}
              className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
                savedSuccess
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-stone-900 hover:bg-stone-800 text-white'
              }`}
            >
              {savedSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  Tarifs & Appareils enregistrés !
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Mémoriser mes tarifs & réglages
                </>
              )}
            </button>
          </div>

          {/* Quick comparative simulation for this duration */}
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900">
                Comparatif pour {totalDurationMinutes} min
              </h3>
              <span className="text-[11px] text-stone-400">Écarts de coût</span>
            </div>

            <div className="space-y-2 text-xs">
              {[
                { id: 'oven_electric' as CookingMethod, name: 'Four électrique (2 000 W)', watts: 2000, type: 'electricity' as const },
                { id: 'induction' as CookingMethod, name: 'Plaque induction (1 800 W)', watts: 1800, type: 'electricity' as const },
                { id: 'air_fryer' as CookingMethod, name: 'Air Fryer (1 400 W)', watts: 1400, type: 'electricity' as const },
                { id: 'pressure_cooker' as CookingMethod, name: 'Autocuiseur / Cookeo (1 200 W)', watts: 1200, type: 'electricity' as const },
                { id: 'gas_hob' as CookingMethod, name: 'Plaque gaz (2.0 kW)', watts: 2000, type: 'gas' as const },
              ].map((item) => {
                const sim = calculateCookingCost(
                  item.id,
                  totalDurationMinutes,
                  simulationSettings,
                  item.watts,
                  item.type
                );
                const isCurrent = selectedMethod === item.id;

                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl transition ${
                      isCurrent
                        ? 'bg-emerald-50 border border-emerald-300 font-bold text-emerald-950'
                        : 'bg-stone-50 hover:bg-stone-100 text-stone-700'
                    }`}
                  >
                    <div>
                      <span>{item.name}</span>
                      {isCurrent && (
                        <span className="ml-2 text-[10px] bg-emerald-200 text-emerald-900 px-1.5 py-0.2 rounded font-semibold">
                          Sélectionné
                        </span>
                      )}
                    </div>
                    <span className="font-bold text-stone-900">
                      {formatFromEur(sim.estimatedCost)}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] text-stone-500 pt-2 border-t border-stone-100">
              💡 <strong>Astuce Économat :</strong> Pour les cuissons de moins de 45 minutes, l'Air Fryer ou l'autocuiseur consomment jusqu'à <strong>50% d'électricité en moins</strong> qu'un four traditionnel grâce à un volume réduit et l'absence de préchauffage long.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
