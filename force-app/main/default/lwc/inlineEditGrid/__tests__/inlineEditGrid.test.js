import { createElement } from 'lwc';
import InlineEditGrid from 'c/inlineEditGrid';

jest.mock(
    '@salesforce/apex/GridItemController.fetch',
    () => ({ default: jest.fn() }),
    { virtual: true }
);
jest.mock(
    '@salesforce/apex/GridItemController.save',
    () => ({ default: jest.fn() }),
    { virtual: true }
);

import fetch from '@salesforce/apex/GridItemController.fetch';
import save from '@salesforce/apex/GridItemController.save';

const flushPromises = () => new Promise(setImmediate);

describe('c-inline-edit-grid', () => {
    afterEach(() => {
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
        jest.clearAllMocks();
    });

    it('loads rows on init', async () => {
        fetch.mockResolvedValue([{ Id: 'a1', Name: 'Item 1', Quantity__c: 1, UnitPrice__c: 10, Total__c: 10, Status__c: 'Draft' }]);

        const element = createElement('c-inline-edit-grid', { is: InlineEditGrid });
        document.body.appendChild(element);

        await flushPromises();
        expect(fetch).toHaveBeenCalled();
        expect(element.rows.length).toBe(1);
    });

    it('blocks save when validation fails', async () => {
        fetch.mockResolvedValue([{ Id: 'a1', Name: 'Item 1', Quantity__c: 1, UnitPrice__c: 10, Total__c: 10, Status__c: 'Draft' }]);
        const element = createElement('c-inline-edit-grid', { is: InlineEditGrid });
        document.body.appendChild(element);
        await flushPromises();

        const dt = element.shadowRoot.querySelector('lightning-datatable');
        dt.dispatchEvent(
            new CustomEvent('save', {
                detail: { draftValues: [{ Id: 'a1', Status__c: 'INVALID' }] }
            })
        );

        await flushPromises();
        expect(save).not.toHaveBeenCalled();
        expect(Object.keys(element.datatableErrors.rows).length).toBe(1);
    });
});
