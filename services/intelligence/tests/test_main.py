from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    response = client.get('/health')
    assert response.status_code == 200
    assert response.json()['status'] == 'ok'


def test_preview_normalizes_and_scores_leads():
    response = client.post('/v1/leads/preview', json={'rows': [
        {'firstName': ' Ada ', 'lastName': 'Lovelace', 'email': 'ADA@EXAMPLE.COM', 'companyName': 'Analytical Engines', 'source': 'Referral'}
    ]})
    assert response.status_code == 200
    item = response.json()['data']['accepted'][0]
    assert item['email'] == 'ada@example.com'
    assert item['score'] == 85
    assert item['scoreReasons']


def test_duplicate_candidates_are_reported_not_silently_imported():
    row = {'firstName': 'Ada', 'lastName': 'Lovelace', 'email': 'ada@example.com'}
    response = client.post('/v1/leads/preview', json={'rows': [row, {**row, 'email': 'ADA@example.com'}]})
    payload = response.json()['data']
    assert payload['validRows'] == 1
    assert payload['duplicateRows'] == 1
    assert payload['duplicates'][0]['duplicateOfRow'] == 1


def test_invalid_email_is_reported():
    response = client.post('/v1/leads/preview', json={'rows': [{'firstName': 'A', 'lastName': 'B', 'email': 'bad'}]})
    assert response.status_code == 200
    assert response.json()['data']['invalidRows'] == 1


def test_forecast_excludes_lost_and_weights_open_pipeline():
    response = client.post('/v1/analytics/forecast', json={'opportunities': [
        {'id': '1', 'amount': 1000, 'probability': 50, 'status': 'OPEN'},
        {'id': '2', 'amount': 500, 'probability': 80, 'status': 'LOST'},
        {'id': '3', 'amount': 200, 'probability': 100, 'status': 'WON'},
    ]})
    data = response.json()['data']
    assert data['openPipeline'] == 1000
    assert data['weightedForecast'] == 500
    assert data['wonValue'] == 200


def test_forecast_rejects_negative_amount():
    response = client.post('/v1/analytics/forecast', json={'opportunities': [{'id': '1', 'amount': -1, 'probability': 50}]})
    assert response.status_code == 422


def test_csv_preview_accepts_utf8_csv_and_reports_duplicates():
    response = client.post('/v1/leads/import/preview', files={'file': ('leads.csv', 'firstName,lastName,email\nAda,Lovelace,ada@example.com\nAda,Lovelace,ADA@example.com\n', 'text/csv')})
    assert response.status_code == 200
    data = response.json()['data']
    assert data['validRows'] == 1
    assert data['duplicateRows'] == 1


def test_csv_preview_requires_name_columns():
    response = client.post('/v1/leads/import/preview', files={'file': ('leads.csv', 'email\na@example.com\n', 'text/csv')})
    assert response.status_code == 400
    assert 'firstName and lastName' in response.json()['detail']
