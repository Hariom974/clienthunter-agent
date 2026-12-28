import { useState } from 'react';
import type { ScoredBusiness, Stage } from '../lib/types';
import { HOT_THRESHOLD, STAGES, WARM_THRESHOLD, WEBSITE_LABEL } from '../lib/types';
import { formatInr } from '../lib/pitch';

interface Props {
  leads: ScoredBusiness[];
  stages: Record<string, Stage>;
  priceInr: number;
  selectedId: string | null;
  onMove: (id: string, stage: Stage) => void;
  onSelect: (b: ScoredBusiness) => void;
}

export default function Pipeline({ leads, stages, priceInr, selectedId, onMove, onSelect }: Props) {
  const [dragOver, setDragOver] = useState<Stage | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  return (
    <div className="pipeline">
      {STAGES.map((stage) => {
        const inStage = leads.filter((l) => (stages[l.id] ?? 'new') === stage.id);
        return (
          <div
            key={stage.id}
            className={`pipeline-col ${dragOver === stage.id ? 'drag-over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(stage.id); }}
            onDragLeave={() => setDragOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData('text/plain');
              if (id) onMove(id, stage.id);
              setDragOver(null);
              setDragging(null);
            }}
          >
            <div className="pipeline-head">
              <span className={`stage-dot stage-${stage.id}`} aria-hidden="true" />
              <span className="pipeline-stage">{stage.label}</span>
              <span className="pipeline-count">{inStage.length}</span>
            </div>
            <div className="pipeline-value">
              {inStage.length > 0 ? `${formatInr(inStage.length * priceInr)} potential` : 'No value yet'}
            </div>
            <div className="pipeline-cards">
              {inStage.map((b) => (
                <article
                  key={b.id}
                  className={`pipeline-card ${selectedId === b.id ? 'selected' : ''} ${dragging === b.id ? 'dragging' : ''}`}
                  draggable
                  onDragStart={(e) => { e.dataTransfer.setData('text/plain', b.id); setDragging(b.id); }}
                  onDragEnd={() => { setDragging(null); setDragOver(null); }}
                  onClick={() => onSelect(b)}
                  title="Open lead — drag to move stage"
                >
                  <div className="pipeline-card-top">
                    <strong>{b.name}</strong>
                    <span className={`score-pill ${b.score >= HOT_THRESHOLD ? 'hot' : b.score >= WARM_THRESHOLD ? 'warm' : 'low'}`}>{b.score}</span>
                  </div>
                  <span className="pipeline-meta">
                    {b.category} · {b.area === b.city ? b.city : `${b.area}, ${b.city}`}
                  </span>
                  <span className="pipeline-meta">
                    {WEBSITE_LABEL[b.websiteStatus]}{b.phone ? ` · ${b.phone}` : b.email ? ` · ${b.email}` : ''}
                  </span>
                  <label className="pipeline-move" onClick={(e) => e.stopPropagation()}>
                    <span className="sr-only">Move {b.name} to stage</span>
                    <select
                      value={stage.id}
                      onChange={(e) => onMove(b.id, e.target.value as Stage)}
                      aria-label={`Move ${b.name} to stage`}
                    >
                      {STAGES.map((s) => (
                        <option key={s.id} value={s.id}>{s.id === stage.id ? `In ${s.label}` : `Move to ${s.label}`}</option>
                      ))}
                    </select>
                  </label>
                </article>
              ))}
              {inStage.length === 0 && <p className="pipeline-empty">Drop leads here</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
