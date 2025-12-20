// DOM Elements
const userForm = document.getElementById('userForm');
const submitBtn = document.getElementById('submitBtn');
const resetBtn = document.getElementById('resetBtn');
const backBtn = document.getElementById('backBtn');
const closeErrorBtn = document.getElementById('closeErrorBtn');

const formSection = document.getElementById('formSection');
const resultsSection = document.getElementById('resultsSection');
const loadingIndicator = document.getElementById('loadingIndicator');
const errorDisplay = document.getElementById('errorDisplay');

// API Configuration
const API_URL = '/api/recommend';

// Form Submission
userForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Collect form data
    const formData = new FormData(userForm);
    const userData = {};
    
    // Process form data
    for (let [key, value] of formData.entries()) {
        // Convert boolean strings to actual booleans
        if (value === 'true') {
            userData[key] = true;
        } else if (value === 'false') {
            userData[key] = false;
        } 
        // Convert numeric fields
        else if (key === 'age_nearest_bday' || key === 'monthly_income' || 
                 key === 'dependents_count' || key === 'bmi') {
            userData[key] = value ? parseFloat(value) : 0;
        }
        // Keep as string
        else {
            userData[key] = value;
        }
    }
    
    // Add unchecked checkboxes as false
    const checkboxes = userForm.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
        if (!checkbox.checked) {
            userData[checkbox.name] = false;
        }
    });
    
    // Set default values for fields not in form
    userData.hazardous_activities = userData.hazardous_activities || "";
    
    // Show loading indicator
    formSection.style.display = 'none';
    loadingIndicator.style.display = 'block';
    
    try {
        // Make API request
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData)
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Failed to get recommendations');
        }
        
        // Display results
        displayResults(result);
        
    } catch (error) {
        console.error('Error:', error);
        showError(error.message || 'An unexpected error occurred. Please try again.');
        formSection.style.display = 'block';
    } finally {
        loadingIndicator.style.display = 'none';
    }
});

// Display Results
function displayResults(result) {
    // Hide form and show results
    formSection.style.display = 'none';
    resultsSection.style.display = 'block';
    
    // Display Policy Recommendation
    displayPolicy(result.policy);
    
    // Display Coverage Analysis
    if (result.coverage_analysis) {
        displayCoverageAnalysis(result.coverage_analysis);
    }
    
    // Display Primary Riders
    if (result.primary_riders && result.primary_riders.length > 0) {
        displayRiders(result.primary_riders, 'primary');
    }
    
    // Display Alternate Riders
    if (result.alternate_riders && result.alternate_riders.length > 0) {
        displayRiders(result.alternate_riders, 'alternate');
    }
    
    // Display Policy Comparison
    if (result.all_policy_scores) {
        displayPolicyComparison(result.all_policy_scores);
    }
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Display Policy Recommendation
function displayPolicy(policy) {
    const policyResult = document.getElementById('policyResult');
    
    const explanation = policy.explanation;
    const explanationHTML = explanation ? `
        <div class="policy-explanation">
            <h4>Why this policy?</h4>
            <p><strong>Summary:</strong> ${explanation.summary || 'N/A'}</p>
            ${explanation.key_reasons ? `
                <p><strong>Key Reasons:</strong></p>
                <ul>
                    ${explanation.key_reasons.map(reason => `<li>${reason}</li>`).join('')}
                </ul>
            ` : ''}
        </div>
    ` : '';
    
    policyResult.innerHTML = `
        <div class="policy-name">${policy.name}</div>
        <div class="policy-score">
            <span class="score-badge">${policy.score}% Match</span>
        </div>
        ${explanationHTML}
    `;
}

// Display Coverage Analysis
function displayCoverageAnalysis(coverage) {
    const coverageCard = document.getElementById('coverageCard');
    const coverageResult = document.getElementById('coverageResult');
    
    const completeness = coverage.completeness_percentage || 0;
    const gaps = coverage.coverage_gaps || [];
    
    let gapsHTML = '';
    if (gaps.length > 0) {
        gapsHTML = `
            <div style="margin-top: 20px;">
                <h4 style="color: #ffc107; margin-bottom: 10px;">⚠️ Coverage Gaps Detected:</h4>
                <ul class="gap-list">
                    ${gaps.map(gap => `<li class="gap-item">${gap}</li>`).join('')}
                </ul>
            </div>
        `;
    }
    
    coverageResult.innerHTML = `
        <div class="coverage-summary">
            <h4>Coverage Completeness</h4>
            <div class="completeness-bar">
                <div class="completeness-fill" style="width: ${completeness}%">
                    ${completeness.toFixed(1)}%
                </div>
            </div>
            <p style="color: #666; margin-top: 10px;">
                Your profile has ${completeness.toFixed(1)}% coverage based on identified risks.
            </p>
            ${gapsHTML}
        </div>
    `;
    
    coverageCard.style.display = 'block';
}

// Display Riders (Primary or Alternate)
function displayRiders(riders, type) {
    const cardId = type === 'primary' ? 'primaryRidersCard' : 'alternateRidersCard';
    const resultId = type === 'primary' ? 'primaryRidersResult' : 'alternateRidersResult';
    
    const card = document.getElementById(cardId);
    const result = document.getElementById(resultId);
    
    const ridersHTML = riders.map(rider => {
        const scores = rider.scores;
        return `
            <div class="rider-item ${type === 'alternate' ? 'alternate' : ''}">
                <div class="rider-header">
                    <div class="rider-name">${rider.name}</div>
                    <div class="rider-score">${rider.score}%</div>
                </div>
                <div class="rider-details">
                    <div class="score-item">
                        <div class="score-label">Rule Score:</div>
                        <div class="score-value">${(scores.rule_score * 100).toFixed(1)}%</div>
                    </div>
                    <div class="score-item">
                        <div class="score-label">NLP Score:</div>
                        <div class="score-value">${(scores.nlp_score * 100).toFixed(1)}%</div>
                    </div>
                    ${scores.trigger_score !== undefined ? `
                        <div class="score-item">
                            <div class="score-label">Trigger Score:</div>
                            <div class="score-value">${(scores.trigger_score * 100).toFixed(1)}%</div>
                        </div>
                    ` : ''}
                    ${scores.gap_fill_boost !== undefined && scores.gap_fill_boost > 0 ? `
                        <div class="score-item">
                            <div class="score-label">Gap Fill Boost:</div>
                            <div class="score-value">+${(scores.gap_fill_boost * 100).toFixed(1)}%</div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
    
    result.innerHTML = ridersHTML;
    card.style.display = 'block';
}

// Display Policy Comparison
function displayPolicyComparison(allPolicyScores) {
    const comparisonCard = document.getElementById('comparisonCard');
    const comparisonResult = document.getElementById('comparisonResult');
    
    // Sort policies by score
    const sortedPolicies = Object.entries(allPolicyScores)
        .map(([name, score]) => ({ name, score }))
        .sort((a, b) => b.score - a.score);
    
    const comparisonHTML = `
        <ul class="comparison-list">
            ${sortedPolicies.map(policy => `
                <li class="comparison-item">
                    <div style="min-width: 150px; font-weight: 600;">${policy.name}</div>
                    <div class="comparison-bar">
                        <div class="comparison-fill" style="width: ${policy.score * 100}%"></div>
                    </div>
                    <div class="comparison-score">${(policy.score * 100).toFixed(1)}%</div>
                </li>
            `).join('')}
        </ul>
    `;
    
    comparisonResult.innerHTML = comparisonHTML;
    comparisonCard.style.display = 'block';
}

// Reset Form
resetBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset the form?')) {
        userForm.reset();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
});

// Back to Form
backBtn.addEventListener('click', () => {
    resultsSection.style.display = 'none';
    formSection.style.display = 'block';
    
    // Hide all result cards
    document.getElementById('coverageCard').style.display = 'none';
    document.getElementById('primaryRidersCard').style.display = 'none';
    document.getElementById('alternateRidersCard').style.display = 'none';
    document.getElementById('comparisonCard').style.display = 'none';
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Show Error
function showError(message) {
    document.getElementById('errorMessage').textContent = message;
    errorDisplay.style.display = 'flex';
}

// Close Error
closeErrorBtn.addEventListener('click', () => {
    errorDisplay.style.display = 'none';
});

// Close error on background click
errorDisplay.addEventListener('click', (e) => {
    if (e.target === errorDisplay) {
        errorDisplay.style.display = 'none';
    }
});

// Form Validation Enhancement
userForm.addEventListener('input', (e) => {
    if (e.target.type === 'number') {
        // Remove invalid characters
        e.target.value = e.target.value.replace(/[^0-9.]/g, '');
    }
});

// Auto-calculate BMI (optional feature)
const bmiInput = document.getElementById('bmi');
if (bmiInput) {
    bmiInput.addEventListener('focus', () => {
        const currentBMI = bmiInput.value;
        if (!currentBMI || currentBMI === '0') {
            bmiInput.placeholder = 'Enter BMI (e.g., 22.5) or calculate from height/weight';
        }
    });
}

// Initialize - Add smooth scroll behavior
document.documentElement.style.scrollBehavior = 'smooth';

// Log form initialization
console.log('Insurance Recommendation System initialized');
console.log('API Endpoint:', API_URL);
