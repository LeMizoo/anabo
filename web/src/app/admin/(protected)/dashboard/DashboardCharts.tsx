'use client'

import Link from 'next/link'
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts'

type ChartData = {
  name: string
  demandes: number
}

type StatusData = {
  name: string
  value: number
}

// Couleurs associées aux statuts
const STATUS_COLORS: Record<string, string> = {
  'NOUVEAU': '#2563EB',      // Bleu
  'CONTACTE': '#EAB308',     // Jaune
  'DEVIS_ENVOYE': '#9333EA', // Violet
  'CONFIRME': '#16A34A',     // Vert
  'TERMINE': '#334155',      // Ardoise (voyage confirmé, retour passé)
  'PERDU': '#DC2626',        // Rouge
}

// Traduction des statuts pour l'affichage
const STATUS_LABELS: Record<string, string> = {
  'NOUVEAU': 'Nouveau',
  'CONTACTE': 'Contacté',
  'DEVIS_ENVOYE': 'Devis envoyé',
  'CONFIRME': 'Confirmé',
  'TERMINE': 'Terminé',
  'PERDU': 'Perdu',
}

// Liste des demandes correspondant à chaque statut (« Terminé » est une vue calculée)
const STATUS_LINKS: Record<string, string> = {
  'TERMINE': '/admin/demandes?suivi=termines',
}
const statusHref = (name: string) => STATUS_LINKS[name] || `/admin/demandes?status=${name}`

export default function DashboardCharts({ data, statusData }: { data: ChartData[], statusData: StatusData[] }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      
      {/* Graphique 1 : Demandes par mois */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Demandes par mois</h2>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6B7280' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280' }} allowDecimals={false} />
              <Tooltip 
                cursor={{ fill: '#F3F4F6' }}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Bar dataKey="demandes" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Graphique 2 : Répartition par statut */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Répartition par statut</h2>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData.filter((entry) => entry.value > 0)}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
              >
                {statusData.filter((entry) => entry.value > 0).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name] || '#9CA3AF'} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value, name) => {
                  if (value === undefined) return ['', ''];
                  return [value, STATUS_LABELS[String(name)] || String(name)];
                }}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        {/* Tous les statuts, même à 0, chacun ouvrant sa liste de demandes */}
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
          {statusData.map((entry) => (
            <li key={entry.name}>
              <Link href={statusHref(entry.name)} className={`flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-gray-50 ${entry.value === 0 ? 'text-gray-400' : 'text-gray-700'}`}>
                <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: entry.value === 0 ? '#D1D5DB' : STATUS_COLORS[entry.name] || '#9CA3AF' }} />
                <span className="flex-1 truncate">{STATUS_LABELS[entry.name] || entry.name}</span>
                <span className="font-semibold tabular-nums">{entry.value}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

    </div>
  )
}