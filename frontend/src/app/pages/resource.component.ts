import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { FormControl, FormRecord, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import {
  CableConnectionStatus,
  CableElement,
  Cabinet,
  CabinetStatus,
  InspectionResult,
  ResourceType,
} from '../core/models';

type Entity = Cabinet | CableElement | InspectionResult;
type FieldValue = string | number;

interface SelectOption {
  value: FieldValue;
  label: string;
}

interface FieldSpec {
  key: string;
  label: string;
  kind: 'text' | 'number' | 'select' | 'textarea';
  initial: FieldValue;
  read: (row: Entity) => FieldValue;
  validators: ValidatorFn[];
  options?: SelectOption[];
  hint?: string;
  editable?: boolean;
}

const CABINET_STATUSES: SelectOption[] = [
  { value: CabinetStatus.InAssembly, label: 'В сборке' },
  { value: CabinetStatus.ReadyForInspection, label: 'Готов к осмотру' },
  { value: CabinetStatus.Accepted, label: 'Принят' },
  { value: CabinetStatus.RequiresCorrection, label: 'Требует исправления' },
];

const CABLE_STATUSES: SelectOption[] = [
  { value: CableConnectionStatus.NotChecked, label: 'Не проверен' },
  { value: CableConnectionStatus.Connected, label: 'Подключён' },
  { value: CableConnectionStatus.IncorrectTerminal, label: 'Неверная клемма' },
  { value: CableConnectionStatus.LooseConnection, label: 'Слабое соединение' },
  { value: CableConnectionStatus.Missing, label: 'Отсутствует' },
];

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-resource',
  template: `
    <div class="breadcrumb"><a routerLink="/dashboard">Главная</a><span>›</span><span>{{ title }}</span></div>
    <div class="page-heading">
      <div>
        <p class="eyebrow">{{ sectionLabel }}</p>
        <h1>{{ title }}</h1>
        <p class="page-description">{{ description }}</p>
      </div>
      <button
        class="button button-primary"
        type="button"
        (click)="openCreate()"
        [disabled]="loading || ((resource === 'cables' || resource === 'inspections') && cabinetOptions.length === 0)"
      >
        <span aria-hidden="true">＋</span> Добавить запись
      </button>
    </div>

    @if (error) { <div class="alert alert-error" role="alert">{{ error }}</div> }
    @if (notice) { <div class="alert alert-success" role="status">{{ notice }}</div> }

    @if (resource === 'inspections') {
      <section class="upload-panel">
        <div class="upload-icon" aria-hidden="true">↑</div>
        <div class="upload-copy">
          <strong>Проверить фотографию шкафа</strong>
          <span>Загрузите изображение до 20 МБ. Распознавание в этой лабораторной работе демонстрационное.</span>
        </div>
        <label class="upload-select-label">
          <span class="sr-only">Шкаф для осмотра</span>
          <select class="form-control" [value]="uploadCabinetId" (change)="setUploadCabinet($event)" [disabled]="cabinetOptions.length === 0">
            @for (option of cabinetOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="button button-outline upload-button">
          Выбрать фото
          <input type="file" accept="image/*" (change)="onFileChanged($event)" />
        </label>
        @if (selectedFile) {
          <span class="upload-file">{{ selectedFile.name }}</span>
          <button class="button button-primary" type="button" [disabled]="uploading" (click)="uploadImage()">
            {{ uploading ? 'Отправляем…' : 'Загрузить' }}
          </button>
        }
      </section>
    }

    <section class="content-card data-card">
      <div class="data-toolbar">
        <div class="search-control">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
          <input type="search" [value]="searchText" (input)="onSearch($event)" [placeholder]="'Поиск: ' + searchPlaceholder" aria-label="Поиск по таблице" />
        </div>
        @if (resource === 'cables') {
          <label class="filter-label">
            <span>Шкаф:</span>
            <select class="form-control filter-select" [value]="cabinetFilter" (change)="setCabinetFilter($event)">
              <option value="">Все шкафы</option>
              @for (option of cabinetOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </label>
        }
        <div class="view-switch" role="group" aria-label="Вид отображения">
          <button type="button" [class.active]="viewMode === 'table'" (click)="viewMode = 'table'" aria-label="Таблица" title="Таблица">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h16M9 5v14m6-14v14"></path></svg>
          </button>
          <button type="button" [class.active]="viewMode === 'cards'" (click)="viewMode = 'cards'" aria-label="Карточки" title="Карточки">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1"></rect><rect x="13" y="3" width="8" height="8" rx="1"></rect><rect x="3" y="13" width="8" height="8" rx="1"></rect><rect x="13" y="13" width="8" height="8" rx="1"></rect></svg>
          </button>
        </div>
      </div>

      @if (loading) {
        <div class="loading-state"><span class="spinner"></span> Загружаем данные API…</div>
      } @else if (visibleRows.length === 0) {
        <div class="empty-state">
          <span>{{ resourceIcon }}</span>
          <strong>{{ rows.length === 0 ? 'Пока нет записей' : 'По вашему запросу ничего не найдено' }}</strong>
          <p>{{ rows.length === 0 ? 'Добавьте первую запись, чтобы начать работу.' : 'Измените поисковый запрос или сбросьте фильтр.' }}</p>
          @if (rows.length === 0) { <button class="text-link" type="button" (click)="openCreate()">＋ Создать запись</button> }
        </div>
      } @else if (viewMode === 'table') {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                @for (field of fields; track field.key) {
                  <th><button class="sort-button" type="button" (click)="sortBy(field)">{{ field.label }}<span>{{ sortIndicator(field) }}</span></button></th>
                }
                <th class="actions-heading">ДЕЙСТВИЯ</th>
              </tr>
            </thead>
            <tbody>
              @for (row of visibleRows; track row.id) {
                <tr>
                  @for (field of fields; track field.key) {
                    <td>
                      @if (isStatusField(field.key)) {
                        <span class="status-badge" [class]="statusClass(field.key, field.read(row))">{{ formatField(field, row) }}</span>
                      } @else if (field.key === 'qualityScore') {
                        <span class="quality-cell">{{ formatField(field, row) }}%</span>
                      } @else {
                        {{ formatField(field, row) }}
                      }
                    </td>
                  }
                  <td class="table-actions">
                    <button class="row-action" type="button" title="Редактировать" aria-label="Редактировать запись" (click)="edit(row)">✎</button>
                    <button class="row-action danger-action" type="button" title="Удалить" aria-label="Удалить запись" (click)="delete(row)">×</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <div class="record-grid">
          @for (row of visibleRows; track row.id) {
            <article class="record-card">
              <div class="record-card-top">
                <span class="record-id">№ {{ row.id }}</span>
                @for (field of fields; track field.key) {
                  @if (isStatusField(field.key)) {
                    <span class="status-badge" [class]="statusClass(field.key, field.read(row))">{{ formatField(field, row) }}</span>
                  }
                }
              </div>
              <h3>{{ cardTitle(row) }}</h3>
              <div class="record-fields">
                @for (field of cardFields; track field.key) {
                  @if (!isStatusField(field.key)) {
                    <div><span>{{ field.label }}</span><strong>{{ formatField(field, row) }}</strong></div>
                  }
                }
              </div>
              <div class="record-actions">
                <button class="button button-small button-outline" type="button" (click)="edit(row)">Редактировать</button>
                <button class="button button-small button-quiet-danger" type="button" (click)="delete(row)">Удалить</button>
              </div>
            </article>
          }
        </div>
      }

      <div class="data-card-footer">
        <span>Показано <strong>{{ visibleRows.length }}</strong> из <strong>{{ rows.length }}</strong> записей</span>
        <span>Нажмите на заголовок столбца, чтобы изменить сортировку</span>
      </div>
    </section>

    @if (showForm) {
      <div class="modal-backdrop" (click)="closeOnBackdrop($event)">
        <section class="modal-card" role="dialog" aria-modal="true" [attr.aria-labelledby]="'editor-title'">
          <div class="modal-heading">
            <div><p class="eyebrow">{{ sectionLabel }}</p><h2 id="editor-title">{{ editingId === null ? 'Новая запись' : 'Редактирование записи' }}</h2></div>
            <button type="button" class="modal-close" aria-label="Закрыть" (click)="closeForm()">×</button>
          </div>
          <p class="modal-description">{{ editingId === null ? 'Заполните поля, отмеченные звёздочкой.' : 'Измените необходимые данные и сохраните запись.' }}</p>
          <form [formGroup]="form" (ngSubmit)="save()" novalidate>
            <div class="form-grid">
              @for (field of editableFields; track field.key) {
                <label class="editor-field" [class.field-wide]="field.kind === 'textarea'">
                  <span>{{ field.label }} <i>*</i></span>
                  @if (field.kind === 'select') {
                    <select class="form-control" [formControlName]="field.key" [class.invalid]="hasFieldError(field.key)">
                      @for (option of field.options ?? []; track option.value) {
                        <option [ngValue]="option.value">{{ option.label }}</option>
                      }
                    </select>
                  } @else if (field.kind === 'textarea') {
                    <textarea class="form-control" rows="3" [formControlName]="field.key" [class.invalid]="hasFieldError(field.key)"></textarea>
                  } @else {
                    <input class="form-control" [type]="field.kind === 'number' ? 'number' : 'text'" [formControlName]="field.key" [class.invalid]="hasFieldError(field.key)" [attr.min]="field.kind === 'number' ? 0 : null" />
                  }
                  @if (field.hint) { <small class="field-hint">{{ field.hint }}</small> }
                  @if (hasFieldError(field.key)) {
                    <small class="field-error">
                      @if (form.controls[field.key]?.hasError('required')) { Обязательное поле. }
                      @else if (form.controls[field.key]?.hasError('min')) { Значение должно быть не меньше допустимого минимума. }
                      @else if (form.controls[field.key]?.hasError('max')) { Значение превышает допустимый максимум. }
                      @else { Проверьте правильность введённых данных. }
                    </small>
                  }
                </label>
              }
            </div>
            <div class="modal-actions">
              <button class="button button-quiet" type="button" (click)="closeForm()">Отмена</button>
              <button class="button button-primary" type="submit" [disabled]="saving">{{ saving ? 'Сохраняем…' : 'Сохранить' }}</button>
            </div>
          </form>
        </section>
      </div>
    }
  `,
})
export class ResourceComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly changeDetector = inject(ChangeDetectorRef);

  protected resource: ResourceType = 'cabinets';
  protected rows: Entity[] = [];
  protected cabinets: Cabinet[] = [];
  protected cabinetOptions: SelectOption[] = [];
  protected loading = true;
  protected saving = false;
  protected uploading = false;
  protected error = '';
  protected notice = '';
  protected searchText = '';
  protected cabinetFilter = '';
  protected viewMode: 'table' | 'cards' = 'table';
  protected sortKey = '';
  protected sortDirection: 'asc' | 'desc' = 'asc';
  protected showForm = false;
  protected editingId: number | null = null;
  protected selectedFile: File | null = null;
  protected uploadCabinetId = 0;
  protected readonly form = new FormRecord<FormControl<FieldValue>>({});

  private readonly cabinetFieldSpecs: FieldSpec[] = [
    { key: 'name', label: 'Название шкафа', kind: 'text', initial: '', read: (row) => 'name' in row ? row.name : '', validators: [Validators.required, Validators.maxLength(80)] },
    { key: 'installationSite', label: 'Место установки', kind: 'text', initial: '', read: (row) => 'installationSite' in row ? row.installationSite : '', validators: [Validators.required, Validators.maxLength(120)] },
    { key: 'projectNumber', label: 'Номер проекта', kind: 'text', initial: '', read: (row) => 'projectNumber' in row ? row.projectNumber : '', validators: [Validators.required, Validators.maxLength(80)] },
    { key: 'responsibleEngineer', label: 'Ответственный инженер', kind: 'text', initial: '', read: (row) => 'responsibleEngineer' in row ? row.responsibleEngineer : '', validators: [Validators.required, Validators.maxLength(100)] },
    { key: 'status', label: 'Статус', kind: 'select', initial: CabinetStatus.InAssembly, read: (row) => 'status' in row ? row.status : CabinetStatus.InAssembly, validators: [Validators.required], options: CABINET_STATUSES },
  ];

  private readonly cableFieldSpecs: FieldSpec[] = [
    { key: 'cabinetId', label: 'Шкаф', kind: 'select', initial: 1, read: (row) => 'cabinetId' in row ? row.cabinetId : 1, validators: [Validators.required, Validators.min(1)], options: [] },
    { key: 'cableMark', label: 'Марка кабеля', kind: 'text', initial: '', read: (row) => 'cableMark' in row ? row.cableMark : '', validators: [Validators.required, Validators.maxLength(100)] },
    { key: 'sourceTerminal', label: 'Исходная клемма', kind: 'text', initial: '', read: (row) => 'sourceTerminal' in row ? row.sourceTerminal : '', validators: [Validators.required, Validators.maxLength(80)] },
    { key: 'targetTerminal', label: 'Целевая клемма', kind: 'text', initial: '', read: (row) => 'targetTerminal' in row ? row.targetTerminal : '', validators: [Validators.required, Validators.maxLength(80)] },
    { key: 'cableType', label: 'Тип кабеля', kind: 'text', initial: '', read: (row) => 'cableType' in row ? row.cableType : '', validators: [Validators.required, Validators.maxLength(60)] },
    { key: 'lengthMeters', label: 'Длина, м', kind: 'number', initial: 1, read: (row) => 'lengthMeters' in row ? row.lengthMeters : 0, validators: [Validators.required, Validators.min(0.01)] },
    { key: 'connectionStatus', label: 'Состояние подключения', kind: 'select', initial: CableConnectionStatus.NotChecked, read: (row) => 'connectionStatus' in row ? row.connectionStatus : CableConnectionStatus.NotChecked, validators: [Validators.required], options: CABLE_STATUSES },
  ];

  private readonly inspectionFieldSpecs: FieldSpec[] = [
    { key: 'cabinetId', label: 'Шкаф', kind: 'select', initial: 1, read: (row) => 'cabinetId' in row ? row.cabinetId : 1, validators: [Validators.required, Validators.min(1)], options: [] },
    { key: 'imageName', label: 'Имя изображения', kind: 'text', initial: '', read: (row) => 'imageName' in row ? row.imageName : '', validators: [Validators.required, Validators.maxLength(200)] },
    { key: 'recognitionStatus', label: 'Статус распознавания', kind: 'text', initial: 'Pending', read: (row) => 'recognitionStatus' in row ? row.recognitionStatus : 'Pending', validators: [Validators.required, Validators.maxLength(40)] },
    { key: 'qualityScore', label: 'Оценка качества', kind: 'number', initial: 0, read: (row) => 'qualityScore' in row ? row.qualityScore : 0, validators: [Validators.required, Validators.min(0), Validators.max(100)] },
    { key: 'defectsCount', label: 'Количество дефектов', kind: 'number', initial: 0, read: (row) => 'defectsCount' in row ? row.defectsCount : 0, validators: [Validators.required, Validators.min(0)] },
    { key: 'comments', label: 'Комментарии', kind: 'textarea', initial: '', read: (row) => 'comments' in row ? row.comments : '', validators: [Validators.required, Validators.maxLength(500)] },
    { key: 'inspectionDate', label: 'Дата осмотра', kind: 'text', initial: '', read: (row) => 'inspectionDate' in row ? row.inspectionDate : '', validators: [], editable: false },
  ];

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      const resource = data['resource'];
      if (resource === 'cabinets' || resource === 'cables' || resource === 'inspections') {
        this.resource = resource;
        this.loadRows();
      }
    });
    this.route.queryParamMap.subscribe((params) => {
      const search = params.get('search');
      if (search !== null) this.searchText = search;
    });
  }

  protected get title(): string {
    return this.resource === 'cabinets' ? 'Шкафы управления'
      : this.resource === 'cables' ? 'Кабельные линии'
      : 'Результаты осмотра';
  }

  protected get description(): string {
    return this.resource === 'cabinets' ? 'Управление объектами и их готовностью к приёмке.'
      : this.resource === 'cables' ? 'Маркировка кабелей, клеммы и состояние соединений.'
      : 'История проверок и демонстрационное распознавание фотографий.';
  }

  protected get sectionLabel(): string {
    return this.resource === 'cabinets' ? 'ОБЪЕКТЫ / ШКАФЫ'
      : this.resource === 'cables' ? 'ОБЪЕКТЫ / КАБЕЛИ'
      : 'КОНТРОЛЬ / ОСМОТРЫ';
  }

  protected get fields(): FieldSpec[] {
    if (this.resource === 'cabinets') return this.cabinetFieldSpecs;
    if (this.resource === 'cables') return this.cableFieldSpecs;
    return this.inspectionFieldSpecs;
  }

  protected get editableFields(): FieldSpec[] {
    return this.fields.filter((field) => field.editable !== false);
  }

  protected get cardFields(): FieldSpec[] {
    return this.fields.filter((field) => field.key !== 'name');
  }

  protected get searchPlaceholder(): string {
    return this.resource === 'cabinets' ? 'названию, проекту или месту установки'
      : this.resource === 'cables' ? 'марке, типу или клемме'
      : 'изображению, статусу или комментарию';
  }

  protected get resourceIcon(): string {
    return this.resource === 'cabinets' ? '▤' : this.resource === 'cables' ? '⌁' : '◉';
  }

  protected get visibleRows(): Entity[] {
    const query = this.searchText.trim().toLocaleLowerCase('ru-RU');
    let result = this.rows.filter((row) => {
      if (this.resource === 'cables' && this.cabinetFilter !== ''
        && (!('cabinetId' in row) || row.cabinetId !== Number(this.cabinetFilter))) return false;
      if (!query) return true;
      return this.fields.some((field) => this.formatField(field, row).toLocaleLowerCase('ru-RU').includes(query));
    });

    if (this.sortKey) {
      const field = this.fields.find((item) => item.key === this.sortKey);
      if (field) {
        const direction = this.sortDirection === 'asc' ? 1 : -1;
        result = [...result].sort((a, b) => this.compareValues(field.read(a), field.read(b)) * direction);
      }
    }
    return result;
  }

  protected openCreate(): void {
    this.editingId = null;
    this.buildForm();
    this.notice = '';
    this.error = '';
    this.showForm = true;
  }

  protected edit(row: Entity): void {
    this.editingId = row.id;
    this.buildForm(row);
    this.notice = '';
    this.error = '';
    this.showForm = true;
  }

  protected closeForm(): void {
    this.showForm = false;
    this.form.reset();
  }

  protected closeOnBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.closeForm();
  }

  protected hasFieldError(key: string): boolean {
    const control = this.form.controls[key];
    return control !== undefined && control.invalid && (control.dirty || control.touched);
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.error = '';
    this.notice = '';
    this.saving = true;
    const id = this.editingId;
    const request: Observable<unknown> = this.resource === 'cabinets'
      ? id === null ? this.api.createCabinet(this.cabinetPayload()) : this.api.updateCabinet(id, this.cabinetPayload())
      : this.resource === 'cables'
        ? id === null ? this.api.createCable(this.cablePayload()) : this.api.updateCable(id, this.cablePayload())
        : id === null ? this.api.createInspection(this.inspectionPayload()) : this.api.updateInspection(id, this.inspectionPayload());

    request.subscribe({
      next: () => {
        this.saving = false;
        this.showForm = false;
        this.notice = id === null ? 'Запись успешно добавлена.' : 'Изменения сохранены.';
        this.loadRows();
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.saving = false;
        this.error = this.getErrorMessage(error, 'Не удалось сохранить запись.');
        this.changeDetector.markForCheck();
      },
    });
  }

  protected delete(row: Entity): void {
    if (!window.confirm(`Удалить запись №${row.id}?`)) return;
    this.error = '';
    this.notice = '';
    const request = this.resource === 'cabinets' ? this.api.deleteCabinet(row.id)
      : this.resource === 'cables' ? this.api.deleteCable(row.id)
      : this.api.deleteInspection(row.id);
    request.subscribe({
      next: () => {
        this.notice = 'Запись удалена.';
        this.loadRows();
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.error = this.getErrorMessage(error, 'Не удалось удалить запись.');
        this.changeDetector.markForCheck();
      },
    });
  }

  protected onSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.searchText = event.target.value;
  }

  protected setCabinetFilter(event: Event): void {
    if (event.target instanceof HTMLSelectElement) this.cabinetFilter = event.target.value;
  }

  protected sortBy(field: FieldSpec): void {
    if (this.sortKey === field.key) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = field.key;
      this.sortDirection = 'asc';
    }
  }

  protected sortIndicator(field: FieldSpec): string {
    return this.sortKey !== field.key ? '↕' : this.sortDirection === 'asc' ? '↑' : '↓';
  }

  protected formatField(field: FieldSpec, row: Entity): string {
    const value = field.read(row);
    const option = field.options?.find((item) => item.value === value);
    if (option) return option.label;
    if (field.key === 'qualityScore') return `${value}`;
    if (field.key === 'inspectionDate') {
      const date = new Date(String(value));
      return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(date);
    }
    return String(value);
  }

  protected isStatusField(key: string): boolean {
    return key === 'status' || key === 'connectionStatus' || key === 'recognitionStatus';
  }

  protected statusClass(key: string, value: FieldValue): string {
    if (key === 'status') return ['status-neutral', 'status-info', 'status-success', 'status-danger'][Number(value)] ?? 'status-neutral';
    if (key === 'connectionStatus') return ['status-neutral', 'status-success', 'status-danger', 'status-warning', 'status-danger'][Number(value)] ?? 'status-neutral';
    return value === 'Completed' ? 'status-success' : 'status-warning';
  }

  protected cardTitle(row: Entity): string {
    if ('name' in row) return row.name;
    if ('cableMark' in row) return row.cableMark;
    return row.imageName || `Осмотр шкафа №${row.cabinetId}`;
  }

  protected setUploadCabinet(event: Event): void {
    if (event.target instanceof HTMLSelectElement) this.uploadCabinetId = Number(event.target.value);
  }

  protected onFileChanged(event: Event): void {
    this.error = '';
    this.notice = '';
    if (!(event.target instanceof HTMLInputElement)) return;
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      this.selectedFile = null;
      return;
    }
    if (!file.type.startsWith('image/')) {
      this.selectedFile = null;
      this.error = 'Выберите файл изображения.';
      event.target.value = '';
      return;
    }
    if (file.size === 0 || file.size > 20_000_000) {
      this.selectedFile = null;
      this.error = 'Размер изображения должен быть больше 0 и не превышать 20 МБ.';
      event.target.value = '';
      return;
    }
    this.selectedFile = file;
    event.target.value = '';
  }

  protected uploadImage(): void {
    if (!this.selectedFile || this.uploadCabinetId < 1) {
      this.error = 'Выберите шкаф и файл изображения.';
      return;
    }
    this.uploading = true;
    this.error = '';
    this.notice = '';
    this.api.uploadInspection(this.uploadCabinetId, this.selectedFile).subscribe({
      next: () => {
        this.uploading = false;
        this.selectedFile = null;
        this.notice = 'Изображение обработано, результат добавлен в список осмотров.';
        this.loadRows();
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.uploading = false;
        this.error = this.getErrorMessage(error, 'Не удалось загрузить изображение.');
        this.changeDetector.markForCheck();
      },
    });
  }

  private loadRows(): void {
    this.loading = true;
    this.error = '';
    const request: Observable<Entity[]> = this.resource === 'cabinets' ? this.api.getCabinets()
      : this.resource === 'cables' ? this.api.getCables()
      : this.api.getInspections();
    request.subscribe({
      next: (rows) => {
        this.rows = rows;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.rows = [];
        this.loading = false;
        this.error = this.getErrorMessage(error, 'Не удалось получить записи из API.');
        this.changeDetector.markForCheck();
      },
    });

    if (this.resource === 'cables' || this.resource === 'inspections') {
      this.api.getCabinets().subscribe({
        next: (cabinets) => {
          this.cabinets = cabinets;
          this.cabinetOptions = cabinets.map((cabinet) => ({ value: cabinet.id, label: `${cabinet.name} · ${cabinet.installationSite}` }));
          this.uploadCabinetId = this.cabinetOptions[0]?.value as number ?? 0;
          this.cableFieldSpecs[0].options = cabinets.map((cabinet) => ({ value: cabinet.id, label: cabinet.name }));
          this.inspectionFieldSpecs[0].options = cabinets.map((cabinet) => ({ value: cabinet.id, label: cabinet.name }));
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.error = this.getErrorMessage(error, 'Не удалось загрузить список шкафов.');
          this.changeDetector.markForCheck();
        },
      });
    }
  }

  private buildForm(row?: Entity): void {
    for (const key of Object.keys(this.form.controls)) this.form.removeControl(key);
    for (const field of this.editableFields) {
      const value = row ? field.read(row) : field.initial;
      this.form.addControl(field.key, new FormControl<FieldValue>(value, {
        nonNullable: true,
        validators: field.validators,
      }));
    }
  }

  private stringValue(key: string): string {
    return String(this.form.controls[key]?.value ?? '');
  }

  private numberValue(key: string): number {
    return Number(this.form.controls[key]?.value ?? 0);
  }

  private cabinetPayload(): Omit<Cabinet, 'id'> {
    return {
      name: this.stringValue('name').trim(),
      installationSite: this.stringValue('installationSite').trim(),
      projectNumber: this.stringValue('projectNumber').trim(),
      responsibleEngineer: this.stringValue('responsibleEngineer').trim(),
      status: this.numberValue('status') as CabinetStatus,
    };
  }

  private cablePayload(): Omit<CableElement, 'id'> {
    return {
      cabinetId: this.numberValue('cabinetId'),
      cableMark: this.stringValue('cableMark').trim(),
      sourceTerminal: this.stringValue('sourceTerminal').trim(),
      targetTerminal: this.stringValue('targetTerminal').trim(),
      cableType: this.stringValue('cableType').trim(),
      lengthMeters: this.numberValue('lengthMeters'),
      connectionStatus: this.numberValue('connectionStatus') as CableConnectionStatus,
    };
  }

  private inspectionPayload(): Omit<InspectionResult, 'id' | 'inspectionDate'> {
    return {
      cabinetId: this.numberValue('cabinetId'),
      imageName: this.stringValue('imageName').trim(),
      recognitionStatus: this.stringValue('recognitionStatus').trim(),
      qualityScore: this.numberValue('qualityScore'),
      defectsCount: this.numberValue('defectsCount'),
      comments: this.stringValue('comments').trim(),
    };
  }

  private compareValues(first: FieldValue, second: FieldValue): number {
    if (typeof first === 'number' && typeof second === 'number') return first - second;
    return String(first).localeCompare(String(second), 'ru-RU', { numeric: true, sensitivity: 'base' });
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (typeof error === 'object' && error !== null && 'status' in error && error.status === 0) {
      return 'Не удалось подключиться к API на localhost:5087. Убедитесь, что сервер запущен.';
    }
    if (typeof error === 'object' && error !== null && 'status' in error && error.status === 404) {
      return 'Запись не найдена: возможно, она уже была удалена.';
    }
    if (typeof error === 'object' && error !== null && 'error' in error && typeof error.error === 'string') {
      return error.error;
    }
    return fallback;
  }
}
