import { LightningElement, track } from 'lwc';
import fetch from '@salesforce/apex/GridItemController.fetch';
import save from '@salesforce/apex/GridItemController.save';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

const STATUS_ALLOWED = new Set(['Draft', 'Approved', 'Rejected']);

export default class InlineEditGrid extends LightningElement {
    @track rows = [];
    @track draftValues = [];
    @track datatableErrors = { rows: {}, table: {} };

    limitSize = 50;
    isLoading = false;

    columns = [
        { label: 'Item Name', fieldName: 'Name', editable: true },
        { label: 'Qty', fieldName: 'Quantity__c', type: 'number', editable: true },
        { label: 'Unit Price', fieldName: 'UnitPrice__c', type: 'currency', editable: true },
        { label: 'Total', fieldName: 'Total__c', type: 'currency' },
        { label: 'Status', fieldName: 'Status__c', editable: true },
        { label: 'Notes', fieldName: 'Notes__c', editable: true }
    ];

    connectedCallback() {
        this.load();
    }

    async load() {
        this.isLoading = true;
        try {
            this.rows = await fetch({ limitSize: this.limitSize });
            this.clearErrors();
        } catch (e) {
            this.toast('Error', this.normalizeError(e), 'error');
        } finally {
            this.isLoading = false;
        }
    }

    refresh = () => this.load();

    handleLimitChange(event) {
        const v = parseInt(event.target.value, 10);
        this.limitSize = Number.isNaN(v) ? 50 : Math.max(5, Math.min(200, v));
    }

    handleCellChange() {
        // Clear table-level error on new edits
        this.datatableErrors = { ...this.datatableErrors, table: {} };
    }

    clearErrors() {
        this.datatableErrors = { rows: {}, table: {} };
    }

    validateDraft(drafts, currentRows) {
        const rowById = new Map(currentRows.map((r) => [r.Id, r]));
        const errors = {};
        let hasAny = false;

        drafts.forEach((d) => {
            const base = rowById.get(d.Id) || {};
            const merged = { ...base, ...d };

            const messages = [];
            const fields = [];

            if (!merged.Name || String(merged.Name).trim().length === 0) {
                messages.push('Name is required.');
                fields.push('Name');
            }
            if (merged.Quantity__c == null || Number(merged.Quantity__c) < 0) {
                messages.push('Quantity must be 0 or greater.');
                fields.push('Quantity__c');
            }
            if (merged.UnitPrice__c == null || Number(merged.UnitPrice__c) < 0) {
                messages.push('Unit Price must be 0 or greater.');
                fields.push('UnitPrice__c');
            }
            if (merged.Status__c && !STATUS_ALLOWED.has(String(merged.Status__c).trim())) {
                messages.push('Status must be one of: Draft, Approved, Rejected.');
                fields.push('Status__c');
            }

            if (messages.length) {
                hasAny = true;
                errors[d.Id] = {
                    title: 'Fix this row',
                    messages,
                    fieldNames: fields
                };
            }
        });

        return { hasAny, errors };
    }

    applyDraftOptimistically(currentRows, drafts) {
        const draftById = new Map(drafts.map((d) => [d.Id, d]));
        const snapshotById = new Map();

        const nextRows = currentRows.map((r) => {
            if (!draftById.has(r.Id)) return r;
            snapshotById.set(r.Id, { ...r });
            return { ...r, ...draftById.get(r.Id) };
        });

        return { nextRows, snapshotById };
    }

    async handleSave(event) {
        const drafts = event.detail.draftValues;

        // 1) client-side validation
        const { hasAny, errors } = this.validateDraft(drafts, this.rows);
        if (hasAny) {
            this.datatableErrors = { rows: errors, table: { title: 'Validation failed', messages: ['Fix highlighted rows before saving.'] } };
            this.toast('Validation', 'Fix highlighted rows before saving.', 'warning');
            return;
        }

        // 2) optimistic UI update
        const { nextRows, snapshotById } = this.applyDraftOptimistically(this.rows, drafts);
        this.rows = nextRows;
        this.isLoading = true;

        try {
            // 3) server save (partial)
            const updates = drafts.map((d) => ({ Id: d.Id, ...d }));
            const outcomes = await save({ updates });

            const failed = outcomes.filter((o) => !o.success);
            const ok = outcomes.filter((o) => o.success);

            // Build per-row errors for failures
            const rowErrors = {};
            failed.forEach((o) => {
                rowErrors[o.id] = {
                    title: 'Save failed',
                    messages: [o.message || 'Unknown error'],
                    fieldNames: o.fieldNames || []
                };
            });

            // 4) revert only failed rows
            if (failed.length) {
                const revertIds = new Set(failed.map((f) => f.id));
                this.rows = this.rows.map((r) => (revertIds.has(r.Id) ? snapshotById.get(r.Id) || r : r));
            }

            // 5) keep drafts only for failed rows (so user can fix them)
            const failedIds = new Set(failed.map((f) => f.id));
            this.draftValues = drafts.filter((d) => failedIds.has(d.Id));

            this.datatableErrors = { rows: rowErrors, table: {} };

            // Toast summary
            if (failed.length === 0) {
                this.toast('Saved', `Saved ${ok.length} row(s).`, 'success');
            } else if (ok.length === 0) {
                this.toast('Not saved', `${failed.length} row(s) failed — review highlighted rows.`, 'error');
            } else {
                this.toast('Partially saved', `Saved ${ok.length} row(s), ${failed.length} failed — review highlighted rows.`, 'warning');
            }
        } catch (e) {
            // On hard failure, revert all optimistic changes
            const ids = new Set(drafts.map((d) => d.Id));
            this.rows = this.rows.map((r) => (ids.has(r.Id) ? snapshotById.get(r.Id) || r : r));
            this.toast('Error', this.normalizeError(e), 'error');
        } finally {
            this.isLoading = false;
        }
    }

    toast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }

    normalizeError(e) {
        // Handles Apex + JS errors
        if (!e) return 'Unknown error';
        if (typeof e === 'string') return e;
        if (e.body) {
            if (Array.isArray(e.body)) return e.body.map((x) => x.message).join(', ');
            return e.body.message || JSON.stringify(e.body);
        }
        return e.message || JSON.stringify(e);
    }
}
