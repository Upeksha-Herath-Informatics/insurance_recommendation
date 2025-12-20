from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from recommender import recommend
import traceback

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Configure Flask
app.config['JSON_SORT_KEYS'] = False
app.config['JSONIFY_PRETTYPRINT_REGULAR'] = True


@app.route('/')
def index():
    """Serve the main page"""
    return render_template('index.html')


@app.route('/api/recommend', methods=['POST'])
def get_recommendation():
    """
    API endpoint to get insurance recommendations
    Expects JSON body with user profile data
    """
    try:
        # Get user data from request
        user_data = request.get_json()
        
        if not user_data:
            return jsonify({'error': 'No user data provided'}), 400
        
        # Validate required fields
        required_fields = ['age_nearest_bday', 'gender', 'monthly_income', 'primary_goal']
        missing_fields = [field for field in required_fields if field not in user_data]
        
        if missing_fields:
            return jsonify({
                'error': f'Missing required fields: {", ".join(missing_fields)}'
            }), 400
        
        # Get recommendations
        result = recommend(user_data, explain=True)
        
        # Check if recommendation was successful
        if 'error' in result:
            return jsonify({'error': result['error']}), 500
        
        # Format response for frontend
        response = {
            'success': True,
            'policy': {
                'name': result['policy'],
                'score': round(result['policy_score'] * 100, 1),
                'explanation': result.get('policy_explanation', {})
            },
            'primary_riders': [
                {
                    'name': name,
                    'score': round(scores['final_score'] * 100, 1),
                    'scores': scores
                }
                for name, scores in result.get('primary_riders', [])
            ],
            'alternate_riders': [
                {
                    'name': name,
                    'score': round(scores['final_score'] * 100, 1),
                    'scores': scores
                }
                for name, scores in result.get('alternate_riders', [])
            ],
            'coverage_analysis': result.get('coverage_analysis', {}),
            'rider_explanations': result.get('rider_explanations', []),
            'all_policy_scores': result.get('all_policy_scores', {}),
            'policy_shap': result.get('policy_shap', {})
        }
        
        return jsonify(response), 200
        
    except Exception as e:
        # Log the error and return a user-friendly message
        print(f"Error in /api/recommend: {str(e)}")
        traceback.print_exc()
        return jsonify({
            'error': f'An error occurred while processing your request: {str(e)}'
        }), 500


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'message': 'Insurance Recommendation API is running'}), 200


@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    return jsonify({'error': 'Endpoint not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    """Handle 500 errors"""
    return jsonify({'error': 'Internal server error'}), 500


if __name__ == '__main__':
    print("\n" + "="*80)
    print("INSURANCE RECOMMENDATION SYSTEM - WEB APPLICATION")
    print("="*80)
    print("\nStarting Flask server...")
    print("Access the application at: http://127.0.0.1:5000")
    print("API endpoint: http://127.0.0.1:5000/api/recommend")
    print("="*80 + "\n")
    
    app.run(debug=True, host='0.0.0.0', port=5000)
