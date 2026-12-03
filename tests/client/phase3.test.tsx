import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQuizbeeQueryClient } from '../../src/lib/queryClient';
import { QuizbeeProvider } from '../../src/context/QuizbeeContext';
import { AccommodationProvider, AccommodationControls } from '../../src/accommodations/AccommodationProvider';
import { QUESTION_TYPE_REGISTRY } from '../../src/questionTypes/registry';
import { EditorPage } from '../../src/pages/editor/EditorPage';
import {
  QUESTION_TYPES,
  getDefaultQuestionPayload,
  questionResponseSchemas,
  type QuestionType,
} from '../../shared/questionTypes';
import type { Question, SubmissionResponse } from '../../src/types';

describe('Phase 3: Client Question-Type Registry Players, Accommodations & Multi-Format EditorPage', () => {
  beforeEach(() => {
    localStorage.clear();
    if (!HTMLCanvasElement.prototype.getContext) {
      HTMLCanvasElement.prototype.getContext = (() => null) as any;
    }
    HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,testsketch';
  });

  it.each(QUESTION_TYPES as readonly QuestionType[])(
    'renders <%s.Player /> and emits a valid SubmissionResponse',
    (qType) => {
      const payload = getDefaultQuestionPayload(qType, `cli_${qType}`) as Question;
      let latestValue: SubmissionResponse | undefined;
      const handleChange = vi.fn((next: SubmissionResponse) => {
        latestValue = next;
      });

      const Plugin = QUESTION_TYPE_REGISTRY[qType];
      expect(Plugin).toBeTruthy();

      render(
        <AccommodationProvider>
          <Plugin.Player
            question={payload}
            value={undefined}
            onChange={handleChange}
            disabled={false}
            accommodations={null}
          />
        </AccommodationProvider>
      );

      switch (qType) {
        case 'multiple_choice':
        case 'multiple_select':
        case 'true_false':
        case 'poll':
        case 'categorize': {
          const btns = screen.getAllByRole('button');
          fireEvent.click(btns[0]);
          break;
        }
        case 'short_text':
        case 'word_cloud':
        case 'open_ended': {
          const input = screen.getByRole('textbox');
          fireEvent.change(input, { target: { value: 'cellular respiration' } });
          break;
        }
        case 'reorder': {
          const moveDownBtns = screen.getAllByRole('button', { name: /move .* down/i });
          fireEvent.click(moveDownBtns[0]);
          break;
        }
        case 'matching':
        case 'dropdown':
        case 'labeling':
        case 'drag_drop': {
          const selects = screen.getAllByRole('combobox') as HTMLSelectElement[];
          const firstValidOption = Array.from(selects[0].options).find((o) => o.value !== '');
          expect(firstValidOption).toBeTruthy();
          fireEvent.change(selects[0], { target: { value: firstValidOption!.value } });
          break;
        }
        case 'fill_blank': {
          const blank1 = screen.getByLabelText('Blank 1');
          fireEvent.change(blank1, { target: { value: 'osmosis' } });
          break;
        }
        case 'math_response': {
          const mathInput = screen.getByLabelText('Math expression input');
          fireEvent.change(mathInput, { target: { value: '1/2' } });
          break;
        }
        case 'hotspot': {
          const canvas = screen.getByLabelText('Hotspot canvas');
          fireEvent.click(canvas);
          break;
        }
        case 'graphing': {
          const gridBtn = screen.getByLabelText('Plot (2, 3)');
          fireEvent.click(gridBtn);
          break;
        }
        case 'draw': {
          fireEvent.click(screen.getByText('Save Sketch'));
          break;
        }
        case 'audio_response': {
          fireEvent.change(screen.getByLabelText('audio response URL'), {
            target: { value: '/api/uploads/sample.webm' },
          });
          break;
        }
        case 'video_response': {
          fireEvent.change(screen.getByLabelText('video response URL'), {
            target: { value: '/api/uploads/sample.mp4' },
          });
          break;
        }
        case 'slide': {
          fireEvent.click(screen.getByText('Got it — Continue'));
          break;
        }
      }

      expect(handleChange).toHaveBeenCalled();
      const parsed = questionResponseSchemas[qType].safeParse(latestValue);
      expect(parsed.success).toBe(true);
    }
  );

  it('toggles accommodations cleanly and triggers speechSynthesis readAloud', () => {
    const speakSpy = vi.fn();
    const cancelSpy = vi.fn();
    (window as any).speechSynthesis = { speak: speakSpy, cancel: cancelSpy };
    (window as any).SpeechSynthesisUtterance = class {
      text: string;
      rate = 1;
      constructor(t: string) {
        this.text = t;
      }
    };

    const { container } = render(
      <AccommodationProvider>
        <AccommodationControls promptText="What happens during osmosis?" />
      </AccommodationProvider>
    );

    const wrapper = container.querySelector('[data-dyslexia-font]')!;
    expect(wrapper.getAttribute('data-dyslexia-font')).toBe('false');
    expect(wrapper.getAttribute('data-high-contrast')).toBe('false');

    fireEvent.click(screen.getByText('Dyslexia Font'));
    fireEvent.click(screen.getByText('High Contrast'));
    fireEvent.click(screen.getByText('Focus Mode'));
    fireEvent.click(screen.getByText('Read Aloud'));

    expect(wrapper.getAttribute('data-dyslexia-font')).toBe('true');
    expect(wrapper.getAttribute('data-high-contrast')).toBe('true');
    expect(wrapper.getAttribute('data-focus-mode')).toBe('true');
    expect(speakSpy).toHaveBeenCalled();
  });

  it('renders unified EditorPage across quiz, flashcards, interactive_video, and passage modes', async () => {
    localStorage.setItem('quizbee_v2_token', 'tok_teacher');
    localStorage.setItem(
      'quizbee_v2_user',
      JSON.stringify({
        id: 'usr_teacher_1',
        name: 'Sarah Lin',
        email: 'teacher@quizbee.com',
        avatar: '',
        role: 'teacher',
        organizationId: 'org_oakridge_high',
        organizationName: 'Oakridge High',
      })
    );

    const sampleResource = {
      id: 'res_edit_1',
      title: 'Cell Transport Lab',
      description: 'Lab review',
      type: 'quiz',
      ownerId: 'usr_teacher_1',
      ownerName: 'Sarah Lin',
      organizationId: 'org_oakridge_high',
      status: 'published',
      visibility: 'school',
      tags: [],
      estimatedMinutes: 10,
      questions: [getDefaultQuestionPayload('multiple_choice', 'q_ed_1')],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const originalFetch = global.fetch;
    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            authenticated: true,
            user: JSON.parse(localStorage.getItem('quizbee_v2_user')!),
            permissions: ['content.read', 'content.create', 'content.edit'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/resources/res_edit_1')) {
        return new Response(JSON.stringify(sampleResource), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/resources')) {
        return new Response(JSON.stringify([sampleResource]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    try {
      const qc = createQuizbeeQueryClient();
      render(
        <QueryClientProvider client={qc}>
          <QuizbeeProvider>
            <AccommodationProvider>
              <MemoryRouter initialEntries={['/teacher/editor/res_edit_1']}>
                <Routes>
                  <Route path="/teacher/editor/:resourceId" element={<EditorPage />} />
                </Routes>
              </MemoryRouter>
            </AccommodationProvider>
          </QuizbeeProvider>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText(/Add from Question Registry \(21 Types\)/i)).toBeTruthy();
      });

      const formatSelect = screen.getByLabelText('Resource format');
      fireEvent.change(formatSelect, { target: { value: 'flashcards' } });
      expect(screen.getByText(/Flashcard Deck/i)).toBeTruthy();

      fireEvent.change(formatSelect, { target: { value: 'interactive_video' } });
      expect(screen.getByText(/Interactive Video Source/i)).toBeTruthy();

      fireEvent.change(formatSelect, { target: { value: 'passage' } });
      expect(screen.getByText(/Reading Passage Stimulus/i)).toBeTruthy();
    } finally {
      global.fetch = originalFetch;
    }
  });
});
