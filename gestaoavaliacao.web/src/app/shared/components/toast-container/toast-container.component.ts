import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (t of toastService.toasts(); track t.id) {
        <div class="toast-card" [class]="'toast-' + t.type">
          <div class="toast-indicator"></div>
          <div class="toast-content">
            <strong>{{ t.title }}</strong>
            <p>{{ t.message }}</p>
          </div>
          <button type="button" class="toast-close" (click)="toastService.dismiss(t.id)" aria-label="Fechar">
            ✕
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        top: 18px;
        right: 18px;
        z-index: 2000;
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-width: 400px;
        width: calc(100vw - 36px);
        pointer-events: none;
      }

      .toast-card {
        pointer-events: auto;
        background: #ffffff;
        border: 1px solid var(--border-color);
        border-radius: 12px;
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.14);
        display: flex;
        align-items: stretch;
        overflow: hidden;
        animation: slideIn 0.2s ease;
      }

      .toast-indicator {
        width: 5px;
        flex-shrink: 0;
      }

      .toast-success .toast-indicator {
        background: var(--success);
      }
      .toast-error .toast-indicator {
        background: var(--danger);
      }
      .toast-warning .toast-indicator {
        background: var(--warning);
      }
      .toast-info .toast-indicator {
        background: var(--primary);
      }

      .toast-content {
        padding: 12px 14px;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 3px;

        strong {
          font-size: 0.84rem;
          color: var(--text-primary);
        }

        p {
          font-size: 0.8rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }
      }

      .toast-close {
        background: transparent;
        border: none;
        color: var(--text-muted);
        padding: 10px 12px;
        cursor: pointer;
        align-self: flex-start;
        font-size: 0.8rem;

        &:hover {
          color: var(--text-primary);
        }
      }

      @keyframes slideIn {
        from {
          opacity: 0;
          transform: translateX(18px);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }
    `,
  ],
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);
}
