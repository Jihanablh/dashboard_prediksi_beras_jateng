import { Info } from 'lucide-react'
import { modelInfo } from '../data/researchResults'
import { formatDate } from '../utils/format'

export function PredictionNote() {
  return <p className="inline-note"><Info size={18} aria-hidden="true" /><span>Prediksi ini adalah hasil penelitian untuk satu tanggal, yaitu {formatDate(modelInfo.targetDate)}. Prediksi tidak menggantikan harga aktual dan tidak menjadi dasar tunggal kebijakan.</span></p>
}
