import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { CableElement, Cabinet, CabinetStatus, InspectionResult } from '../core/models';

@Component({
  imports: [RouterLink],
  selector: 'app-dashboard',
  template: `
    <div class="breadcrumb"><a routerLink="/dashboard">Главная</a><span>›</span><span>Рабочий стол</span></div>
    <div class="page-heading dashboard-heading">
      <div>
        <p class="eyebrow">УЧЕБНЫЙ ПОРТАЛ / АСУ ТП</p>
        <h1>Рабочий стол</h1>
        <p class="page-description">Сводная информация по объектам и последним проверкам.</p>
      </div>
      <a class="button button-primary" routerLink="/cabinets"><span aria-hidden="true">＋</span> Добавить шкаф</a>
    </div>

    @if (error) {
      <div class="alert alert-error" role="alert">{{ error }}</div>
    }

    <section class="stat-grid" aria-label="Сводные показатели">
      <article class="stat-card">
        <div class="stat-icon stat-blue">▤</div>
        <div><p>Шкафы управления</p><strong>{{ cabinets.length }}</strong></div>
        <a routerLink="/cabinets" aria-label="Перейти к шкафам">↗</a>
      </article>
      <article class="stat-card">
        <div class="stat-icon stat-gold">⌁</div>
        <div><p>Кабельные линии</p><strong>{{ cables.length }}</strong></div>
        <a routerLink="/cables" aria-label="Перейти к кабелям">↗</a>
      </article>
      <article class="stat-card">
        <div class="stat-icon stat-green">◉</div>
        <div><p>Проведено осмотров</p><strong>{{ inspections.length }}</strong></div>
        <a routerLink="/inspections" aria-label="Перейти к осмотрам">↗</a>
      </article>
      <article class="stat-card">
        <div class="stat-icon stat-red">!</div>
        <div><p>Требуют внимания</p><strong>{{ attentionCount }}</strong></div>
        <a routerLink="/reports" aria-label="Перейти к отчетам">↗</a>
      </article>
    </section>

    <section class="content-card dashboard-table-card">
      <div class="section-heading">
        <div>
          <h2>Состояние шкафов</h2>
          <p>Объекты и результаты последнего осмотра</p>
        </div>
        <a class="text-link" routerLink="/cabinets">Все шкафы <span aria-hidden="true">→</span></a>
      </div>
      @if (loading) {
        <div class="loading-state"><span class="spinner"></span> Загружаем данные API…</div>
      } @else if (cabinets.length === 0) {
        <div class="empty-state"><span>▤</span><strong>Шкафы пока не добавлены</strong><a routerLink="/cabinets">Добавить первый шкаф →</a></div>
      } @else {
        <div class="table-wrap">
          <table>
            <thead><tr><th>ОБЪЕКТ</th><th>МЕСТО УСТАНОВКИ</th><th>КАБЕЛИ</th><th>СРЕДНЯЯ ОЦЕНКА</th><th>СТАТУС</th><th></th></tr></thead>
            <tbody>
              @for (cabinet of cabinets; track cabinet.id) {
                <tr>
                  <td><span class="table-primary">{{ cabinet.name }}</span><small class="table-secondary">Проект {{ cabinet.projectNumber }}</small></td>
                  <td>{{ cabinet.installationSite }}</td>
                  <td><span class="count-pill">{{ cableCount(cabinet.id) }}</span></td>
                  <td>
                    <span class="quality-cell">{{ averageQuality(cabinet.id) }}%</span>
                    <span class="quality-track"><i [style.width.%]="averageQuality(cabinet.id)"></i></span>
                  </td>
                  <td><span class="status-badge" [class]="cabinetStatusClass(cabinet.status)">{{ cabinetStatus(cabinet.status) }}</span></td>
                  <td><a class="row-link" [routerLink]="['/cabinets']" [queryParams]="{ search: cabinet.name }" [attr.aria-label]="'Открыть шкаф ' + cabinet.name">→</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>

    <section class="dashboard-bottom">
      <article class="content-card quick-actions">
        <div class="section-heading">
          <div><h2>Быстрый доступ</h2><p>Основные разделы портала</p></div>
        </div>
        <a class="quick-action" routerLink="/cabinets"><span class="quick-icon stat-blue">▤</span><span><strong>Шкафы управления</strong><small>Список, создание и редактирование</small></span><b>→</b></a>
        <a class="quick-action" routerLink="/cables"><span class="quick-icon stat-gold">⌁</span><span><strong>Кабельные линии</strong><small>Клеммы, маркировка и подключение</small></span><b>→</b></a>
        <a class="quick-action" routerLink="/inspections"><span class="quick-icon stat-green">◉</span><span><strong>Осмотры и фото</strong><small>Результаты и загрузка изображений</small></span><b>→</b></a>
      </article>
      <article class="content-card tip-card">
        <div class="tip-mark" aria-hidden="true">✦</div>
        <p class="eyebrow">ПОДСКАЗКА</p>
        <h2>Отчёты в одном месте</h2>
        <p>Сравнивайте результаты осмотров, находите кабели с проблемами и оценивайте готовность шкафов.</p>
        <a class="button button-outline" routerLink="/reports">Открыть отчёты <span aria-hidden="true">→</span></a>
        <div class="tip-decoration" aria-hidden="true"></div>
      </article>
    </section>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  protected cabinets: Cabinet[] = [];
  protected cables: CableElement[] = [];
  protected inspections: InspectionResult[] = [];
  protected loading = true;
  protected error = '';

  protected get attentionCount(): number {
    return this.cabinets.filter((cabinet) => cabinet.status !== CabinetStatus.Accepted).length
      + this.cables.filter((cable) => cable.connectionStatus > 1).length;
  }

  ngOnInit(): void {
    forkJoin({
      cabinets: this.api.getCabinets(),
      cables: this.api.getCables(),
      inspections: this.api.getInspections(),
    }).subscribe({
      next: (data) => {
        this.cabinets = data.cabinets;
        this.cables = data.cables;
        this.inspections = data.inspections;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.error = this.getErrorMessage(error);
        this.loading = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  protected cableCount(cabinetId: number): number {
    return this.cables.filter((cable) => cable.cabinetId === cabinetId).length;
  }

  protected averageQuality(cabinetId: number): number {
    const scores = this.inspections
      .filter((inspection) => inspection.cabinetId === cabinetId)
      .map((inspection) => inspection.qualityScore);
    return scores.length === 0 ? 0 : Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  }

  protected cabinetStatus(status: CabinetStatus): string {
    return ['В сборке', 'Готов к осмотру', 'Принят', 'Требует исправления'][status] ?? 'Неизвестно';
  }

  protected cabinetStatusClass(status: CabinetStatus): string {
    return ['status-neutral', 'status-info', 'status-success', 'status-danger'][status] ?? 'status-neutral';
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'status' in error && error.status === 0) {
      return 'Не удалось подключиться к API на localhost:5087. Убедитесь, что сервер запущен.';
    }
    return 'Не удалось загрузить данные. Проверьте доступность Web API и повторите попытку.';
  }
}
