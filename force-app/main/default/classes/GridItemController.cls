public with sharing class GridItemController {

    public class SaveOutcome {
        @AuraEnabled public Id id;
        @AuraEnabled public Boolean success;
        @AuraEnabled public String message;
        @AuraEnabled public List<String> fieldNames;

        public SaveOutcome(Id id, Boolean success, String message, List<String> fieldNames) {
            this.id = id;
            this.success = success;
            this.message = message;
            this.fieldNames = fieldNames;
        }
    }

    @AuraEnabled(cacheable=true)
    public static List<Grid_Item__c> fetch(Integer limitSize) {
        Integer lim = (limitSize == null || limitSize <= 0) ? 50 : Math.min(limitSize, 200);
        return [
            SELECT Id, Name, Quantity__c, UnitPrice__c, Total__c, Status__c, Notes__c, LastModifiedDate
            FROM Grid_Item__c
            ORDER BY LastModifiedDate DESC
            LIMIT :lim
        ];
    }

    /**
     * Partial-save update endpoint.
     * Uses Database.update(allOrNone=false) so the UI can keep only failing rows in edit state.
     */
    @AuraEnabled
    public static List<SaveOutcome> save(List<Grid_Item__c> updates) {
        if (updates == null || updates.isEmpty()) {
            return new List<SaveOutcome>();
        }

        // Defensive: avoid accidental inserts from UI
        for (Grid_Item__c r : updates) {
            if (r.Id == null) {
                throw new AuraHandledException('Updates must include Id.');
            }
        }

        Database.SaveResult[] results = Database.update(updates, false);
        List<SaveOutcome> outcomes = new List<SaveOutcome>();

        for (Integer i = 0; i < results.size(); i++) {
            Database.SaveResult sr = results[i];
            Grid_Item__c row = updates[i];

            if (sr.isSuccess()) {
                outcomes.add(new SaveOutcome(row.Id, true, 'Saved', new List<String>()));
                continue;
            }

            List<String> msgs = new List<String>();
            List<String> fns = new List<String>();
            for (Database.Error e : sr.getErrors()) {
                msgs.add(e.getMessage());
                if (e.getFields() != null) {
                    for (String f : e.getFields()) {
                        fns.add(f);
                    }
                }
            }
            outcomes.add(new SaveOutcome(row.Id, false, String.join(msgs, ' | '), fns));
        }
        return outcomes;
    }
}
