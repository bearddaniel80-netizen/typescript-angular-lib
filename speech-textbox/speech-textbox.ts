import { Component, DestroyRef, inject, input, model, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';

// Minimal typings for the parts of the Web Speech API used here.
interface SpeechResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionCtor = new () => Recognition;

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Microphone access is blocked. Allow it in your browser settings.',
  'audio-capture': 'No microphone found. Connect one and try again.',
  'no-speech': 'No speech heard. Select the microphone and try again.',
  network: 'The speech service is unreachable. Check your connection.',
  'language-not-supported': 'This language is not supported for dictation.',
};

@Component({
  selector: 'app-speech-textbox',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTooltipModule,
  ],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic">
      <mat-label>{{ label() }}</mat-label>
      <textarea
        matInput
        rows="4"
        [value]="value()"
        [readonly]="listening()"
        (input)="value.set($any($event.target).value)"
      ></textarea>

      <button
        matIconButton
        matSuffix
        type="button"
        [disabled]="!supported"
        [class.listening]="listening()"
        [attr.aria-label]="listening() ? 'Stop dictation' : 'Start dictation'"
        [attr.aria-pressed]="listening()"
        [matTooltip]="listening() ? 'Stop dictation' : 'Start dictation'"
        (click)="toggle()"
      >
        <mat-icon>{{ listening() ? 'stop' : 'mic' }}</mat-icon>
      </button>

      <mat-hint aria-live="polite">
        @if (!supported) {
          Dictation is not supported in this browser.
        } @else if (error()) {
          {{ error() }}
        } @else if (listening()) {
          Listening…
        }
      </mat-hint>
    </mat-form-field>
  `,
  styles: `
    :host { display: block; }
    mat-form-field { width: 100%; }
    button.listening { color: var(--mat-sys-error); }
  `,
})
export class SpeechTextboxComponent {
  readonly label = input('Message');
  readonly lang = input('en-US');
  readonly value = model('');

  protected readonly listening = signal(false);
  protected readonly error = signal('');

  private readonly ctor: RecognitionCtor | undefined =
    (globalThis as any).SpeechRecognition ??
    (globalThis as any).webkitSpeechRecognition;

  protected readonly supported = !!this.ctor;
  private recognition?: Recognition;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (!this.recognition) return;
      this.recognition.onresult = null;
      this.recognition.onerror = null;
      this.recognition.onend = null;
      this.recognition.abort();
    });
  }

  protected toggle(): void {
    if (this.listening()) {
      this.recognition?.stop();
    } else {
      this.start();
    }
  }

  private start(): void {
    if (!this.ctor) return;

    // Dictated text is appended to whatever is already in the box.
    const base = this.value().trimEnd();
    const recognition = new this.ctor();
    recognition.lang = this.lang();
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      const spoken = Array.from(event.results, (r) => r[0].transcript)
        .join('')
        .trim();
      this.value.set([base, spoken].filter(Boolean).join(' '));
    };
    recognition.onerror = ({ error }) => {
      if (error !== 'aborted') {
        this.error.set(ERROR_MESSAGES[error] ?? `Dictation failed: ${error}`);
      }
    };
    recognition.onend = () => this.listening.set(false);

    this.error.set('');
    this.recognition = recognition;
    recognition.start();
    this.listening.set(true);
  }
}