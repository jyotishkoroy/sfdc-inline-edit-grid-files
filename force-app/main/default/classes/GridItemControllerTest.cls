@IsTest
private class GridItemControllerTest {

    @TestSetup
    static void seed() {
        List<Grid_Item__c> items = new List<Grid_Item__c>();
        for (Integer i = 0; i < 5; i++) {
            items.add(new Grid_Item__c(
                Name = 'Item ' + i,
                Quantity__c = 1 + i,
                UnitPrice__c = 10.00,
                Status__c = 'Draft',
                Notes__c = 'Seed row'
            ));
        }
        insert items;
    }

    @IsTest
    static void fetchReturnsRows() {
        Test.startTest();
        List<Grid_Item__c> rows = GridItemController.fetch(10);
        Test.stopTest();
        System.assert(rows.size() > 0, 'Expected seeded rows');
        System.assertNotEquals(null, rows[0].Total__c, 'Expected formula field to be present');
    }

    @IsTest
    static void savePartialSucceeds() {
        List<Grid_Item__c> rows = [SELECT Id, Name, Status__c FROM Grid_Item__c ORDER BY Name ASC LIMIT 2];

        // Good update
        rows[0].Status__c = 'Approved';

        // Bad update: invalid picklist value -> should fail
        rows[1].Status__c = 'NotAStatus';

        Test.startTest();
        List<GridItemController.SaveOutcome> outcomes = GridItemController.save(rows);
        Test.stopTest();

        System.assertEquals(2, outcomes.size(), 'Expected one outcome per row');
        System.assertEquals(true, outcomes[0].success, 'First row should succeed');
        System.assertEquals(false, outcomes[1].success, 'Second row should fail');
        System.assert(outcomes[1].message != null && outcomes[1].message.length() > 0, 'Expected error message');
    }
}
