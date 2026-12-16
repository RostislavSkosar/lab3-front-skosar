import { DecimalPipe } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import {
  CableConnectionStatus,
  CableTypeSummary,
  CabinetStatus,
  CabinetSummary,
  DefectiveCable,
  InspectionRanking,
  UnreadyCabinet,
} from '../core/models';

@Component({
  imports: [DecimalPipe, RouterLink],
  selector: 'app-reports',
  template: `
    <div class="breadcrumb"><a routerLink="/dashboard">Главная</a><span>›</span><span>Отчёты и сводки</span></div>
    <div class="page-heading">
      <div>
        <p class="eyebrow">АНАЛИТИКА / СВОДНЫЕ ДАННЫЕ</p>
        <h1>Отчёты и сводки</h1>
        <p class="page-description">Показатели готовности, проверок и кабельных подключений.</p>
      </div>
      <button class="button button-outline" type="button" (click)="load()" [disabled]="loading">
        <span aria-hidden="true">↻</span> Обновить данные
      </button>
    </div>

    @if (error) { <div class="alert alert-error" role="alert">{{ error }}</div> }
    @if (loading) {
      <div class="content-card loading-state report-loading"><span class="spinner"></span> Загружаем отчёты API…</div>
    } @else {
      <section class="report-grid">
        <article class="content-card report-card report-wide">
          <div class="section-heading">
            <div><span class="report-icon report-blue">▤</span><h2>Сводка по шкафам</h2><p>Кабельная комплектация и средняя оценка осмотра</p></div>
            <span class="report-count">{{ summaries.length }} объекта</span>
          </div>
          @if (summaries.length === 0) { <div class="report-empty">Нет данных для сводки.</div> } @else {
            <div class="table-wrap">
              <table>
                <thead><tr><th>ШКАФ</th><th>МЕСТО УСТАНОВКИ</th><th>КАБЕЛИ</th><th>СРЕДНЯЯ ОЦЕНКА</th><th>СТАТУС</th></tr></thead>
                <tbody>
                  @for (item of summaries; track item.id) {
                    <tr>
                      <td><span class="table-primary">{{ item.name }}</span></td>
                      <td>{{ item.installationSite }}</td>
                      <td>{{ item.cableCount }}</td>
                      <td><span class="quality-cell">{{ item.averageQuality | number:'1.0-1' }}%</span><span class="quality-track"><i [style.width.%]="item.averageQuality"></i></span></td>
                      <td><span class="status-badge" [class]="cabinetStatusClass(item.status)">{{ cabinetStatus(item.status) }}</span></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </article>

        <article class="content-card report-card">
          <div class="section-heading">
            <div><span class="report-icon report-red">!</span><h2>Кабели с проблемами</h2><p>Соединения, требующие внимания</p></div>
            <span class="report-count">{{ defectiveCables.length }}</span>
          </div>
          @if (defectiveCables.length === 0) { <div class="report-empty positive">Проблемных подключений нет.</div> } @else {
            <div class="report-list">
              @for (item of defectiveCables; track item.id) {
                <div class="report-list-row">
                  <span class="report-list-icon status-danger">!</span>
                  <div><strong>{{ item.cableMark }}</strong><small>{{ item.cabinetName || 'Без шкафа' }} · {{ item.sourceTerminal }} → {{ item.targetTerminal }}</small></div>
                  <span class="status-badge status-danger">{{ cableStatus(item.connectionStatus) }}</span>
                </div>
              }
            </div>
          }
          <a class="report-link" routerLink="/cables">Открыть кабельные линии →</a>
        </article>

        <article class="content-card report-card">
          <div class="section-heading">
            <div><span class="report-icon report-green">★</span><h2>Рейтинг осмотров</h2><p>Результаты по оценке качества</p></div>
            <span class="report-count">{{ ranking.length }}</span>
          </div>
          @if (ranking.length === 0) { <div class="report-empty">Осмотры ещё не проводились.</div> } @else {
            <div class="ranking-list">
              @for (item of ranking; track item.id; let index = $index) {
                <div class="ranking-row">
                  <span class="rank-number">{{ (index + 1).toString().padStart(2, '0') }}</span>
                  <div class="ranking-main"><strong>{{ item.cabinetName }}</strong><small>{{ item.qualityCategory }} · дефектов: {{ item.defectsCount }}</small><span class="quality-track"><i [style.width.%]="item.qualityScore"></i></span></div>
                  <b>{{ item.qualityScore }}%</b>
                </div>
              }
            </div>
          }
        </article>

        <article class="content-card report-card">
          <div class="section-heading">
            <div><span class="report-icon report-gold">◷</span><h2>Не готовы к приёмке</h2><p>Последняя доступная оценка осмотра</p></div>
            <span class="report-count">{{ unreadyCabinets.length }}</span>
          </div>
          @if (unreadyCabinets.length === 0) { <div class="report-empty positive">Все шкафы приняты.</div> } @else {
            <div class="report-list">
              @for (item of unreadyCabinets; track item.id) {
                <div class="report-list-row">
                  <span class="report-list-icon status-warning">◷</span>
                  <div><strong>{{ item.name }}</strong><small>{{ cabinetStatus(item.status) }}</small></div>
                  <span class="score-chip">{{ item.lastQualityScore === null ? 'Нет оценки' : item.lastQualityScore + '%' }}</span>
                </div>
              }
            </div>
          }
          <a class="report-link" routerLink="/cabinets">Открыть шкафы управления →</a>
        </article>

        <article class="content-card report-card">
          <div class="section-heading">
            <div><span class="report-icon report-blue">⌁</span><h2>Кабели по типам</h2><p>Распределение количества и длины</p></div>
            <span class="report-count">{{ cableTypes.length }} типа</span>
          </div>
          @if (cableTypes.length === 0) { <div class="report-empty">Нет кабелей для группировки.</div> } @else {
            <div class="type-list">
              @for (item of cableTypes; track item.cableType; let index = $index) {
                <div class="type-row">
                  <div class="type-name"><span class="type-dot" [class]="'dot-' + (index % 4)"></span><strong>{{ item.cableType }}</strong><small>{{ item.cableCount }} каб.</small></div>
                  <span class="type-length">{{ item.totalLengthMeters | number:'1.0-1' }} м</span>
                </div>
                <div class="type-track"><i [style.width.%]="typeBarWidth(item.cableCount)"></i></div>
              }
            </div>
          }
          <a class="report-link" routerLink="/cables">Открыть кабельные линии →</a>
        </article>
      </section>
    }
  `,
})
export class ReportsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  protected summaries: CabinetSummary[] = [];
  protected defectiveCables: DefectiveCable[] = [];
  protected ranking: InspectionRanking[] = [];
  protected unreadyCabinets: UnreadyCabinet[] = [];
  protected cableTypes: CableTypeSummary[] = [];
  protected loading = true;
  protected error = '';

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading = true;
    this.error = '';
    forkJoin({
      summaries: this.api.getCabinetSummary(),
      defectiveCables: this.api.getDefectiveCables(),
      ranking: this.api.getInspectionRanking(),
      unreadyCabinets: this.api.getUnreadyCabinets(),
      cableTypes: this.api.getCablesByType(),
    }).subscribe({
      next: (data) => {
        this.summaries = data.summaries;
        this.defectiveCables = data.defectiveCables;
        this.ranking = data.ranking;
        this.unreadyCabinets = data.unreadyCabinets;
        this.cableTypes = data.cableTypes;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.loading = false;
        this.error = this.getErrorMessage(error);
        this.changeDetector.markForCheck();
      },
    });
  }

  protected cabinetStatus(status: CabinetStatus): string {
    return ['В сборке', 'Готов к осмотру', 'Принят', 'Требует исправления'][status] ?? 'Неизвестно';
  }

  protected cabinetStatusClass(status: CabinetStatus): string {
    return ['status-neutral', 'status-info', 'status-success', 'status-danger'][status] ?? 'status-neutral';
  }

  protected cableStatus(status: CableConnectionStatus): string {
    return ['Не проверен', 'Подключён', 'Неверная клемма', 'Слабое соединение', 'Отсутствует'][status] ?? 'Неизвестно';
  }

  protected typeBarWidth(count: number): number {
    const largest = Math.max(...this.cableTypes.map((item) => item.cableCount), 1);
    return Math.max(8, Math.round((count / largest) * 100));
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'status' in error && error.status === 0) {
      return 'Не удалось подключиться к API на localhost:5087. Убедитесь, что сервер запущен.';
    }
    return 'Не удалось получить отчёты. Проверьте доступность Web API и повторите попытку.';
  }
}
