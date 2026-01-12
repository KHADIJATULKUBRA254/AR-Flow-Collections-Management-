
import React from 'react';
import { useData } from '../contexts/DataContext';
import { Card } from '../components/UIComponents';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend
} from 'recharts';
import { DollarSign, AlertCircle, Clock, CheckCircle } from 'lucide-react';

const KPICard: React.FC<{ title: string, value: string, icon: React.ReactNode, color: string }> = ({ title, value, icon, color }) => (
  <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 flex items-center justify-between">
    <div>
      <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
    </div>
    <div className={`p-3 rounded-full ${color} text-white`}>
      {icon}
    </div>
  </div>
);

const CustomBarTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 border border-slate-200 shadow-lg rounded text-sm">
        <p className="font-semibold text-slate-700 mb-1">Bucket: {label}</p>
        <p className="text-indigo-600 font-mono">
          Total: ${payload[0].value.toLocaleString()}
        </p>
      </div>
    );
  }
  return null;
};

const CustomPieTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-white p-3 border border-slate-200 shadow-lg rounded text-sm">
        <p className="font-semibold text-slate-700 mb-1">{data.name}</p>
        <p className="text-indigo-600 font-mono">
          Amount: ${data.value.toLocaleString()}
        </p>
      </div>
    );
  }
  return null;
};

const Dashboard: React.FC = () => {
  const { metrics } = useData();
  
  const agingData = [
    { name: 'Current', value: metrics.agingBuckets['Current'] },
    { name: '0-30', value: metrics.agingBuckets['0-30'] },
    { name: '31-60', value: metrics.agingBuckets['31-60'] },
    { name: '61-90', value: metrics.agingBuckets['61-90'] },
    { name: '90+', value: metrics.agingBuckets['90+'] },
  ];

  const pieData = [
    { name: 'Paid Amount', value: metrics.totalPaid },
    { name: 'Outstanding', value: metrics.totalOutstanding },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard 
          title="Total Outstanding" 
          value={`$${metrics.totalOutstanding.toLocaleString()}`} 
          icon={<DollarSign size={24} />} 
          color="bg-blue-500"
        />
        <KPICard 
          title="Total Overdue" 
          value={`$${metrics.totalOverdue.toLocaleString()}`} 
          icon={<AlertCircle size={24} />} 
          color="bg-rose-500"
        />
        <KPICard 
          title="Average DSO" 
          value={`${Math.round(metrics.avgDSO)} Days`} 
          icon={<Clock size={24} />} 
          color="bg-amber-500"
        />
        <KPICard 
          title="Collection Rate" 
          value={`${metrics.paidPercentage.toFixed(1)}%`} 
          icon={<CheckCircle size={24} />} 
          color="bg-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Aging Summary" className="h-[450px]">
          <div className="h-[380px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={agingData} 
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(value) => `$${value/1000}k`} />
                <Tooltip content={<CustomBarTooltip />} cursor={{ fill: '#f1f5f9' }} />
                <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]}>
                  {agingData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index > 2 ? '#ef4444' : '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Paid vs Outstanding Amount" className="h-[450px]">
          <div className="h-[380px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 20 }}>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={120}
                  fill="#8884d8"
                  paddingAngle={2}
                  dataKey="value"
                >
                  <Cell key="cell-paid" fill="#10b981" />
                  <Cell key="cell-outstanding" fill="#f43f5e" />
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
