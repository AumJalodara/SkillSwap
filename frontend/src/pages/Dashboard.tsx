import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BookOpen, Star, Clock, Activity, Coins } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: credits, isLoading: creditsLoading } = useQuery({
    queryKey: ['credits_balance'],
    queryFn: async () => {
      const res = await api.get('/credits/balance');
      return res.data.balance;
    }
  });

  const { data: skills = [], isLoading: skillsLoading } = useQuery({
    queryKey: ['my_skills'],
    queryFn: async () => {
      const res = await api.get('/skills/me');
      return res.data;
    }
  });

  const lessons = useQuery({
    queryKey: ['sessions'],
    refetchInterval: 60000,
    queryFn: async () => (await api.get('/sessions/')).data
  });
  const upcoming = (lessons.data ?? [])
    .filter((s: any) => s.status === 'SCHEDULED' && Date.parse(s.scheduled_at) >= lessons.dataUpdatedAt)
    .sort((a: any, b: any) => Date.parse(a.scheduled_at) - Date.parse(b.scheduled_at))
    .slice(0, 3);

  const matches = useQuery({
    queryKey: ['recommendations'],
    queryFn: async () => (await api.get('/matches/recommendations')).data
  });

  const { data: pendingMatches = [], isLoading: matchesLoading } = useQuery({
    queryKey: ['pending_matches'],
    queryFn: async () => {
      const res = await api.get('/matches/pending');
      return res.data;
    }
  });

  const acceptMatchMutation = useMutation({
    mutationFn: async (matchId: number) => {
      const res = await api.patch(`/matches/${matchId}/accept`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending_matches'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['accepted_matches'] });
    }
  });

  const rejectMatchMutation = useMutation({
    mutationFn: async (matchId: number) => {
      const res = await api.patch(`/matches/${matchId}/reject`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending_matches'] });
    }
  });

  const teachingCount = skills.filter((s: any) => s.type === 'TEACH').length;
  const learningCount = skills.filter((s: any) => s.type === 'LEARN').length;

  const stats = [
    { label: 'Skill Credits', value: creditsLoading ? '...' : (credits ?? 0), icon: Coins, color: 'text-amber-500', bg: 'bg-amber-50' },
    { label: 'Skills Teaching', value: skillsLoading ? '...' : teachingCount, icon: BookOpen, color: 'text-indigo-500', bg: 'bg-indigo-50' },
    { label: 'Skills Learning', value: skillsLoading ? '...' : learningCount, icon: Star, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { label: 'Pending Matches', value: matchesLoading ? '...' : pendingMatches.length, icon: Activity, color: 'text-blue-500', bg: 'bg-blue-50' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Welcome, {user?.name} 👋</h1>
        <p className="text-slate-600 mt-2">Here is what's happening with your skill exchanges today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
            <div className={`p-4 rounded-full ${stat.bg} ${stat.color}`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{stat.label}</p>
              <h3 className="text-2xl font-bold text-slate-900">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2 text-indigo-500" />
              Upcoming Sessions
            </h2>
            {lessons.isLoading ? 'Loading sessions...' : lessons.isError ? 'Could not load sessions.' :
              upcoming.length === 0 ? <p>No upcoming sessions.</p> : upcoming.map((lesson: any) => (
                <Link key={lesson.id} to="/sessions" className="block border-t border-slate-100 py-3 hover:text-indigo-700">
                  <strong>{lesson.skill.name}</strong> with {lesson.teacher_id === user?.id ? lesson.learner.name : lesson.teacher.name}
                  <div className="text-sm text-slate-500">{new Date(lesson.scheduled_at).toLocaleString()} · {lesson.duration_minutes} min</div>
                </Link>
              ))}
            <Link to="/sessions" className="mt-3 inline-block text-indigo-600 hover:underline">Manage sessions</Link>
          </div>
          
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center">
              <Activity className="w-5 h-5 mr-2 text-emerald-500" />
              Pending Match Requests
            </h2>
            <div className="space-y-4">
              {pendingMatches.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  No pending match requests right now.
                </div>
              ) : (
                pendingMatches.map((match: any) => (
                  <div key={match.id} className="p-4 border border-slate-100 rounded-xl flex justify-between items-center bg-slate-50">
                    <div>
                      <h3 className="font-bold text-slate-900">{match.user1.name}</h3>
                      <p className="text-sm text-slate-500">Wants to match with you!</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => acceptMatchMutation.mutate(match.id)}
                        disabled={acceptMatchMutation.isPending || rejectMatchMutation.isPending}
                        className="bg-emerald-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-600 transition-colors disabled:opacity-50"
                      >
                        Accept Match
                      </button>
                      <button 
                        onClick={() => rejectMatchMutation.mutate(match.id)}
                        disabled={acceptMatchMutation.isPending || rejectMatchMutation.isPending}
                        className="bg-rose-50 text-rose-600 border border-rose-200 px-4 py-2 rounded-lg font-medium hover:bg-rose-100 transition-colors disabled:opacity-50"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-900">Top Matches</h2>
              <Link to="/discover" className="text-sm text-indigo-600 hover:underline">View all</Link>
            </div>
            {matches.isLoading ? 'Finding matches...' : matches.isError ? 'Could not load matches.' :
              matches.data?.length ? matches.data.slice(0, 3).map((match: any) => (
                <Link key={match.user_id} to="/discover" className="block border-t border-slate-100 py-3 hover:text-indigo-700">
                  <strong>{match.name}</strong>
                  <p className="text-sm text-slate-500">{match.teaches.length ? 'Teaches ' + match.teaches.join(', ') : 'Wants to learn ' + match.wants.join(', ')}</p>
                </Link>
              )) : <Link to="/skills" className="text-indigo-600">Update your skills to find matches</Link>}
          </div>
        </div>
      </div>
    </div>
  );
}
