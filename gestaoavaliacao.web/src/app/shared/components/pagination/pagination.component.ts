import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (totalElements() > 0) {
      <div class="pagination-bar">
        <div class="pagination-meta">
          <span>
            Exibindo <strong>{{ startItem() }}–{{ endItem() }}</strong> de
            <strong>{{ totalElements() }}</strong> registro(s)
          </span>
          <span class="disk-tag" title="Paginação SQL LIMIT/OFFSET executada diretamente no banco H2">
            Paginação em Disco
          </span>
        </div>

        <div class="pagination-controls">
          <label class="size-selector">
            <span>Por página:</span>
            <select
              [ngModel]="size()"
              (ngModelChange)="onSizeChange($event)"
              aria-label="Itens por página"
            >
              @for (opt of sizeOptions; track opt) {
                <option [ngValue]="opt">{{ opt }}</option>
              }
            </select>
          </label>

          <div class="page-buttons">
            <button
              type="button"
              class="page-btn"
              [disabled]="first()"
              (click)="goTo(0)"
              title="Primeira página"
            >
              «
            </button>
            <button
              type="button"
              class="page-btn"
              [disabled]="first()"
              (click)="goTo(page() - 1)"
              title="Página anterior"
            >
              ‹
            </button>

            <span class="page-indicator">
              Página <strong>{{ page() + 1 }}</strong> de <strong>{{ totalPages() || 1 }}</strong>
            </span>

            <button
              type="button"
              class="page-btn"
              [disabled]="last()"
              (click)="goTo(page() + 1)"
              title="Próxima página"
            >
              ›
            </button>
            <button
              type="button"
              class="page-btn"
              [disabled]="last()"
              (click)="goTo(totalPages() - 1)"
              title="Última página"
            >
              »
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .pagination-bar {
        padding: 12px 20px;
        border-top: 1px solid var(--border-color);
        background: var(--bg-subtle);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        font-size: 0.82rem;
        color: var(--text-secondary);
        font-variant-numeric: tabular-nums;
      }

      .pagination-meta {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .disk-tag {
        font-size: 0.7rem;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 999px;
        background: #e0e7ff;
        color: #3730a3;
      }

      .pagination-controls {
        display: flex;
        align-items: center;
        gap: 14px;
        flex-wrap: wrap;
      }

      .size-selector {
        display: inline-flex;
        align-items: center;
        gap: 6px;

        select {
          padding: 4px 8px;
          border-radius: 6px;
          border: 1px solid var(--border-strong);
          background: #ffffff;
          font-weight: 600;
          color: var(--text-primary);
          cursor: pointer;
        }
      }

      .page-buttons {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }

      .page-indicator {
        padding: 0 8px;
      }

      .page-btn {
        min-width: 30px;
        height: 30px;
        border-radius: 6px;
        border: 1px solid var(--border-strong);
        background: #ffffff;
        color: var(--text-primary);
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: all 0.14s ease;

        &:hover:not(:disabled) {
          border-color: var(--primary);
          color: var(--primary);
          background: var(--primary-soft);
        }

        &:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
      }
    `,
  ],
})
export class PaginationComponent {
  readonly page = input<number>(0);
  readonly size = input<number>(10);
  readonly totalElements = input<number>(0);
  readonly totalPages = input<number>(0);
  readonly first = input<boolean>(true);
  readonly last = input<boolean>(true);

  readonly pageChange = output<number>();
  readonly sizeChange = output<number>();

  protected readonly sizeOptions = [5, 10, 20, 50];

  protected readonly startItem = computed(() => {
    if (this.totalElements() === 0) return 0;
    return this.page() * this.size() + 1;
  });

  protected readonly endItem = computed(() => {
    const end = (this.page() + 1) * this.size();
    return Math.min(end, this.totalElements());
  });

  protected goTo(targetPage: number): void {
    if (targetPage < 0 || targetPage >= this.totalPages()) return;
    this.pageChange.emit(targetPage);
  }

  protected onSizeChange(newSize: number): void {
    this.sizeChange.emit(Number(newSize));
  }
}
