import { Flame, ChevronRight } from 'lucide-react';
import { dur, shortDate, PROBE_COLORS, probeStatusColor, probeStatusBorderColor } from '../utils/helpers';
import ProbeFreshness from './ProbeFreshness';

// Last-resort label when no device state label is available.
// "M180280635-ch2" → "Ch 2",  "M180280635-s3" → "Ch 3"
function shortProbeLabel(probeId) {
  const m = /-(?:ch|s)?(\d+)$/.exec(probeId);
  return m ? `Ch ${m[1]}` : probeId;
}

function StatPill({ label, value }) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 12, padding: '1rem', textAlign: 'center', flex: 1 }}>
      <div className="gradient-text" style={{ fontFamily: 'var(--mono)', fontSize: 22, fontWeight: 500 }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</div>
    </div>
  );
}

function RecentCard({ cook, onClick }) {
  return (
    <button onClick={onClick} className="card-interactive"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 12, padding: '1rem', cursor: 'pointer', minWidth: 160,
        textAlign: 'left', fontFamily: 'inherit' }}>
      <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 4 }}>{shortDate(cook.startTime)}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 600, marginBottom: 6 }}>{cook.cut}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {[1,2,3,4,5].map(s => (
          <span key={s} style={{ color: s <= cook.rating ? 'var(--amber)' : 'var(--ash)', fontSize: 12 }}>★</span>
        ))}
      </div>
      {cook.endTime && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4, fontFamily: 'var(--mono)' }}>{dur(cook.startTime, cook.endTime)}</div>}
    </button>
  );
}

export default function DashboardTab({ cooks, activeCook, allActiveCooks, liveProbes, channelMeta, onGoActive, onNewCook, onSelectCook, onOpenDevices }) {
  const activeCooks = allActiveCooks?.length > 0 ? allActiveCooks : (activeCook ? [activeCook] : []);
  const completed = cooks.filter(c => c.status === 'complete');
  const totalHours = completed.reduce((acc, c) => acc + (c.endTime && c.startTime ? (c.endTime - c.startTime) : 0), 0);
  const cutCounts = completed.reduce((a, c) => { a[c.cut] = (a[c.cut] || 0) + 1; return a; }, {});
  const favCut = Object.entries(cutCounts).sort((a,b) => b[1]-a[1])[0]?.[0] || '—';
  const recent = [...completed].sort((a, b) => b.startTime - a.startTime).slice(0, 4);
  const hasLiveProbe = [...(liveProbes?.values() ?? [])].some(probe => probe.status === 'active');
  const hasStaleProbe = [...(liveProbes?.values() ?? [])].some(probe => probe.status === 'stale');

  return (
    <div className="fadein">
      {/* Quick start */}
      {activeCooks.length === 0 && (
        <button className="btn-primary" onClick={onNewCook}
          style={{ width: '100%', marginBottom: '1.5rem', padding: '14px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 15 }}>
            <Flame size={18} /> Start a cook
        </button>
      )}


      <button type="button" className="btn flow-device-link" onClick={onOpenDevices}>Connect probes</button>
      {/* Active cook cards (one per active cook) */}
      {activeCooks.map(cook => (
        <button key={cook.id} onClick={() => onGoActive(cook.id)}
          className="breathe-glow"
          style={{
          background: 'var(--surface)', border: '1px solid rgba(255,107,53,0.4)',
          borderRadius: 14, padding: '1.25rem', marginBottom: '1rem', cursor: 'pointer',
          boxShadow: '0 0 24px rgba(255,107,53,0.12)',
          width: '100%', textAlign: 'left', fontFamily: 'inherit',
          color: 'var(--text)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="live-pulse" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--ember)', display: 'inline-block' }} />
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 600, color: 'var(--ember)' }}>ACTIVE COOK</span>
            </div>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--text2)' }}>{dur(cook.startTime)}</span>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, marginBottom: 10 }}>{cook.name}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {cook.probes.map((p, i) => {
              const last = p.readings.slice(-1)[0];
              return (
                <div key={i} style={{ background: 'var(--surface-raised)', borderRadius: 8, padding: '6px 12px',
                  border: `1px solid ${PROBE_COLORS[i % PROBE_COLORS.length]}40` }}>
                  <div style={{ fontSize: 10, color: 'var(--text3)', marginBottom: 2 }}>{p.name}</div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 18, color: PROBE_COLORS[i % PROBE_COLORS.length] }}>
                    {last ? `${last.temp}°` : '—'}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 12, color: 'var(--ember)', fontSize: 13 }}>
            <span>Monitor cook</span><ChevronRight size={14} />
          </div>
        </button>
      ))}
      {activeCooks.length > 0 && <div style={{ marginBottom: '0.5rem' }} />}

      {/* Live MQTT readings */}
      {liveProbes?.size > 0 && (
        <div style={{ background: 'var(--surface)', border: `1px solid ${hasLiveProbe ? 'rgba(16,185,129,0.25)' : hasStaleProbe ? 'rgba(245,158,11,0.3)' : 'var(--border)'}`,
          borderRadius: 14, padding: '1.25rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: hasLiveProbe ? 'var(--green)' : hasStaleProbe ? 'var(--amber)' : 'var(--text2)',
              display: 'inline-block' }} />
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600 }}>{hasLiveProbe ? 'Live Readings' : 'Last Readings'}</span>
          </div>
          <p className="flow-help">Device and replay readings are not recorded in a cook. Log temperatures manually to save them.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[...liveProbes.values()].map(probe => {
              const chMeta = channelMeta?.get(probe.probeId);
              // chMeta?.label: user-defined name from device state (e.g. "Brisket Flat")
              // shortProbeLabel: friendly fallback when no state message has arrived yet
              const label = chMeta?.label || shortProbeLabel(probe.probeId);
              const isAlarming = chMeta?.highAlarming || chMeta?.lowAlarming;
              return (
                <div key={probe.probeId} style={{ background: 'var(--surface-raised)', borderRadius: 8, padding: '6px 12px',
                  border: `1px solid ${isAlarming ? 'rgba(239,68,68,0.5)' : probeStatusBorderColor(probe.status)}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                    <span style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>{label}</span>
                    {isAlarming && (
                      <span role="status" aria-label={chMeta.highAlarming ? 'High alarm' : 'Low alarm'}
                        style={{ fontSize: 9, background: 'rgba(239,68,68,0.2)', color: 'var(--red)',
                          borderRadius: 4, padding: '1px 4px', fontWeight: 600, letterSpacing: '0.04em' }}>
                        {chMeta.highAlarming ? 'HIGH' : 'LOW'}
                      </span>
                    )}
                  </div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 18,
                    color: isAlarming ? 'var(--red)' : probeStatusColor(probe.status) }}>
                    {probe.lastReading ? `${probe.lastReading.temp.valueF.toFixed(1)}°` : '—'}
                  </div>
                  <ProbeFreshness key={`${probe.status}-${probe.lastReading?.timestamp.capturedAt ?? 'none'}`}
                    probe={probe} style={{ display: 'block', fontSize: 11, color: 'var(--text2)', marginTop: 2 }} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Stats strip */}
      <div style={{ display: 'flex', gap: 10, marginBottom: '1.5rem' }}>
        <StatPill label="Total Cooks" value={completed.length} />
        <StatPill label="Hours Smoked" value={Math.round(totalHours / 3600000)} />
        <StatPill label="Fav Cut" value={favCut.length > 8 ? favCut.slice(0,7)+'…' : favCut} />
      </div>


      {/* Recent cooks */}
      {recent.length > 0 && (
        <>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--text2)',
            textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Recent Cooks</div>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 8 }}>
            {recent.map(c => <RecentCard key={c.id} cook={c} onClick={() => onSelectCook(c.id)} />)}
          </div>
        </>
      )}

      {cooks.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text2)' }}>
          <Flame size={48} style={{ color: 'var(--ember)', opacity: 0.55, marginBottom: 12 }} />
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text)', marginBottom: 8 }}>No cooks yet</div>
          <div style={{ fontSize: 13 }}>Start your first cook to see stats here.</div>
        </div>
      )}
    </div>
  );
}
