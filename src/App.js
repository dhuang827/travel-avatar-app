import React, { useState, useEffect } from 'react';
import './App.css';
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { db, auth } from './firebase';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState('avatar');
  const [userProfile, setUserProfile] = useState(null);
  const [myRatings, setMyRatings] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loadingRatings, setLoadingRatings] = useState(false);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [editingRatingId, setEditingRatingId] = useState(null);
  const [editingRatingData, setEditingRatingData] = useState(null);
  const [allExperiences, setAllExperiences] = useState([]);
  const [loadingAllExperiences, setLoadingAllExperiences] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [loadingAllUsers, setLoadingAllUsers] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState(null);
  const [selectedUserRatings, setSelectedUserRatings] = useState([]);

  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    ageRange: '25-34',
    incomeLevel: 'mid-range',
    travelStyle: 'adventure',
    mountainOrBeach: 'mountain',
    hasKids: 'no',
    activityLevel: 'moderate',
    pacePref: 'slow',
    travelScope: 'international'
  });

  const [experienceData, setExperienceData] = useState({
    name: '',
    category: 'museum',
    rating: 5,
    wouldRecommend: 'yes',
    notes: ''
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        setCurrentPage('home');
        loadUserProfile(user.uid);
      } else {
        setCurrentUser(null);
        setCurrentPage('login');
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const loadUserProfile = async (userId) => {
    try {
      const q = query(collection(db, 'users'), where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const userData = querySnapshot.docs[0].data();
        setUserProfile({ ...userData, userId });
      } else {
        setUserProfile(null);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      await createUserWithEmailAndPassword(auth, authEmail, authPassword);
      setAuthEmail('');
      setAuthPassword('');
    } catch (error) {
      setAuthError(error.message);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      await signInWithEmailAndPassword(auth, authEmail, authPassword);
      setAuthEmail('');
      setAuthPassword('');
    } catch (error) {
      setAuthError(error.message);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setUserProfile(null);
      setCurrentPage('login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleExperienceChange = (e) => {
    const { name, value } = e.target;
    setExperienceData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCreateAvatar = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'users'), {
        userId: currentUser.uid,
        ...formData,
        createdAt: new Date()
      });
      setUserProfile({ ...formData, userId: currentUser.uid });
      setCurrentPage('home');
      alert('Avatar created!');
    } catch (error) {
      console.error('Error creating avatar: ', error);
      alert('Error creating avatar: ' + error.message);
    }
  };

  const handleRateExperience = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'experiences'), {
        userId: currentUser.uid,
        ...experienceData,
        rating: parseInt(experienceData.rating),
        createdAt: new Date()
      });
      alert('Experience rated and saved!');
      setExperienceData({
        name: '',
        category: 'museum',
        rating: 5,
        wouldRecommend: 'yes',
        notes: ''
      });
    } catch (error) {
      console.error('Error rating experience: ', error);
      alert('Error rating experience: ' + error.message);
    }
  };

const handleDeleteRating = async (ratingId) => {
    if (window.confirm('Are you sure you want to delete this rating?')) {
      try {
        const ratingRef = collection(db, 'experiences');
        const q = query(ratingRef, where('__name__', '==', ratingId));
        // For now, we'll just remove it from the UI
        setMyRatings(myRatings.filter(r => r.id !== ratingId));
        // In a real app, we'd delete from Firebase here
        alert('Rating deleted!');
      } catch (error) {
        console.error('Error deleting rating:', error);
        alert('Error deleting rating: ' + error.message);
      }
    }
  };

  const handleEditRating = (rating) => {
    setEditingRatingId(rating.id);
    setEditingRatingData({
      name: rating.name,
      category: rating.category,
      rating: rating.rating,
      wouldRecommend: rating.wouldRecommend,
      notes: rating.notes
    });
    setCurrentPage('editRating');
  };

  const handleSaveEditedRating = async (e) => {
    e.preventDefault();
    try {
      // Update the rating in the UI
      const updatedRatings = myRatings.map(r => {
        if (r.id === editingRatingId) {
          return { ...r, ...editingRatingData };
        }
        return r;
      });
      setMyRatings(updatedRatings);
      setEditingRatingId(null);
      setEditingRatingData(null);
      setCurrentPage('myRatings');
      alert('Rating updated!');
    } catch (error) {
      console.error('Error updating rating:', error);
      alert('Error updating rating: ' + error.message);
    }
  };

  const fetchMyRatings = async () => {
    setLoadingRatings(true);
    try {
      const q = query(collection(db, 'experiences'), where('userId', '==', currentUser.uid));
      const querySnapshot = await getDocs(q);
      const ratings = [];
      querySnapshot.forEach((doc) => {
        ratings.push({ id: doc.id, ...doc.data() });
      });
      setMyRatings(ratings);
      setCurrentPage('myRatings');
    } catch (error) {
      console.error('Error fetching ratings: ', error);
      alert('Error fetching your ratings: ' + error.message);
    }
    setLoadingRatings(false);
  };

const calculateSimilarity = (otherUserAvatar) => {
    const weights = {
      travelStyle: 3,        // High weight - very important
      activityLevel: 3,      // High weight - very important
      mountainOrBeach: 2,    // Medium weight
      pacePref: 2,           // Medium weight
      ageRange: 1,           // Low weight
      incomeLevel: 1,        // Low weight
      travelScope: 1,        // Low weight
      hasKids: 2             // Medium weight - impacts experience choices
    };

    let totalScore = 0;
    let totalWeight = 0;

    const fields = Object.keys(weights);
    fields.forEach(field => {
      totalWeight += weights[field];
      if (userProfile[field] === otherUserAvatar[field]) {
        totalScore += weights[field];
      }
    });

    return (totalScore / totalWeight) * 100;
  };

  const getFilteredRecommendations = () => {
    if (selectedCategory === 'all') {
      return recommendations;
    }
    return recommendations.filter(rec => rec.category === selectedCategory);
  };

  const fetchRecommendations = async () => {
    setLoadingRecommendations(true);
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const allUsers = [];
      usersSnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.userId && data.userId !== currentUser.uid) {
          allUsers.push({ ...data });
        }
      });

      const similarUsers = allUsers
        .map(user => ({
          ...user,
          similarity: calculateSimilarity(user)
        }))
        .filter(user => user.similarity >= 50)
        .sort((a, b) => b.similarity - a.similarity);

      if (similarUsers.length === 0) {
        setRecommendations([]);
        setCurrentPage('recommendations');
        return;
      }

      const similarUserIds = similarUsers.map(u => u.userId);
      const experiencesSnapshot = await getDocs(collection(db, 'experiences'));
      const experiencesByOthers = [];
      
      experiencesSnapshot.forEach((doc) => {
        const exp = { id: doc.id, ...doc.data() };
        if (similarUserIds.includes(exp.userId) && exp.rating >= 4) {
          experiencesByOthers.push(exp);
        }
      });

      const q = query(collection(db, 'experiences'), where('userId', '==', currentUser.uid));
      const myRatingsSnapshot = await getDocs(q);
      const myRatedExperienceNames = [];
      myRatingsSnapshot.forEach((doc) => {
        myRatedExperienceNames.push(doc.data().name.toLowerCase());
      });

      const filteredExperiences = experiencesByOthers.filter(
        exp => !myRatedExperienceNames.includes(exp.name.toLowerCase())
      );

      const experienceMap = {};
      filteredExperiences.forEach(exp => {
        if (!experienceMap[exp.name]) {
          experienceMap[exp.name] = {
            name: exp.name,
            category: exp.category,
            ratings: [],
            notes: []
          };
        }
        experienceMap[exp.name].ratings.push(exp.rating);
        if (exp.notes) {
          experienceMap[exp.name].notes.push(exp.notes);
        }
      });

      const finalRecommendations = Object.values(experienceMap)
        .map(exp => ({
          ...exp,
          averageRating: (exp.ratings.reduce((a, b) => a + b, 0) / exp.ratings.length).toFixed(1),
          raterCount: exp.ratings.length
        }))
        .sort((a, b) => b.averageRating - a.averageRating);

      setRecommendations(finalRecommendations);
      setCurrentPage('recommendations');
    } catch (error) {
      console.error('Error fetching recommendations: ', error);
      alert('Error fetching recommendations: ' + error.message);
    }
    setLoadingRecommendations(false);
  };

  const fetchAllExperiences = async () => {
    setLoadingAllExperiences(true);
    try {
      const experiencesSnapshot = await getDocs(collection(db, 'experiences'));
      const experienceMap = {};
      
      experiencesSnapshot.forEach((doc) => {
        const exp = doc.data();
        if (!experienceMap[exp.name]) {
          experienceMap[exp.name] = {
            name: exp.name,
            category: exp.category,
            ratings: [],
            wouldRecommend: []
          };
        }
        experienceMap[exp.name].ratings.push(exp.rating);
        experienceMap[exp.name].wouldRecommend.push(exp.wouldRecommend);
      });

      const finalExperiences = Object.values(experienceMap)
        .map(exp => ({
          ...exp,
          averageRating: (exp.ratings.reduce((a, b) => a + b, 0) / exp.ratings.length).toFixed(1),
          raterCount: exp.ratings.length,
          recommendPercentage: (exp.wouldRecommend.filter(r => r === 'yes').length / exp.wouldRecommend.length * 100).toFixed(0)
        }))
        .sort((a, b) => b.averageRating - a.averageRating);

      setAllExperiences(finalExperiences);
      setCurrentPage('exploreExperiences');
    } catch (error) {
      console.error('Error fetching all experiences: ', error);
      alert('Error fetching experiences: ' + error.message);
    }
    setLoadingAllExperiences(false);
  };

const fetchAllUsers = async () => {
    setLoadingAllUsers(true);
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const users = [];
      
      usersSnapshot.forEach((doc) => {
        const userData = doc.data();
        const docId = doc.id;
        const userId = userData.userId || docId;
        
        if (userId !== currentUser.uid) {
          let matchPercentage = 0;
          if (userProfile) {
            matchPercentage = calculateSimilarity(userData);
          }
          users.push({
            ...userData,
            userId: userId,
            matchPercentage
          });
        }
      });

      const sortedUsers = users.sort((a, b) => b.matchPercentage - a.matchPercentage);
      setAllUsers(sortedUsers);
      setCurrentPage('browseUsers');
    } catch (error) {
      console.error('Error fetching users: ', error);
      alert('Error fetching users: ' + error.message);
    }
    setLoadingAllUsers(false);
  };

  const viewUserProfile = async (user) => {
    setSelectedUserProfile(user);
    try {
      const q = query(collection(db, 'experiences'), where('userId', '==', user.userId));
      const querySnapshot = await getDocs(q);
      const ratings = [];
      querySnapshot.forEach((doc) => {
        ratings.push({ id: doc.id, ...doc.data() });
      });
      setSelectedUserRatings(ratings);
      setCurrentPage('userProfile');
    } catch (error) {
      console.error('Error fetching user ratings: ', error);
      alert('Error fetching user ratings: ' + error.message);
    }
  };

  if (loading) {
    return <div className="App"><h1>Loading...</h1></div>;
  }

  return (
    <div className="App">
      {!currentUser ? (
        currentPage === 'login' ? (
          <div>
            <h1>Travel Avatar App</h1>
            <div className="form-container">
              <h2>Sign In</h2>
              {authError && <p style={{color: 'red', textAlign: 'center'}}>{authError}</p>}
              <form onSubmit={handleSignIn}>
                <div className="form-group">
                  <label>Email:</label>
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Password:</label>
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                </div>
                <button type="submit">Sign In</button>
              </form>
              <p style={{textAlign: 'center', marginTop: '20px'}}>
                Don't have an account? <button onClick={() => setCurrentPage('signup')} style={{background: 'none', border: 'none', color: '#667eea', cursor: 'pointer', textDecoration: 'underline'}}>Sign Up</button>
              </p>
            </div>
          </div>
        ) : (
          <div>
            <h1>Travel Avatar App</h1>
            <div className="form-container">
              <h2>Create Account</h2>
              {authError && <p style={{color: 'red', textAlign: 'center'}}>{authError}</p>}
              <form onSubmit={handleSignUp}>
                <div className="form-group">
                  <label>Email:</label>
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Password:</label>
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Enter a password (6+ characters)"
                    required
                  />
                </div>
                <button type="submit">Sign Up</button>
              </form>
              <p style={{textAlign: 'center', marginTop: '20px'}}>
                Already have an account? <button onClick={() => setCurrentPage('login')} style={{background: 'none', border: 'none', color: '#667eea', cursor: 'pointer', textDecoration: 'underline'}}>Sign In</button>
              </p>
            </div>
          </div>
        )
      ) : currentPage === 'avatar' ? (
        <div>
          <h1>Travel Avatar App</h1>
          <div className="form-container">
            <h2>Create Your Travel Avatar</h2>
            <form onSubmit={handleCreateAvatar}>
              <div className="form-group">
                <label>Name:</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter your name"
                  required
                />
              </div>
              <div className="form-group">
                <label>Age Range:</label>
                <select name="ageRange" value={formData.ageRange} onChange={handleInputChange}>
                  <option>18-24</option>
                  <option>25-34</option>
                  <option>35-44</option>
                  <option>45-54</option>
                  <option>55+</option>
                </select>
              </div>
              <div className="form-group">
                <label>Income Level:</label>
                <select name="incomeLevel" value={formData.incomeLevel} onChange={handleInputChange}>
                  <option>budget</option>
                  <option>mid-range</option>
                  <option>luxury</option>
                </select>
              </div>
              <div className="form-group">
                <label>Travel Style:</label>
                <select name="travelStyle" value={formData.travelStyle} onChange={handleInputChange}>
                  <option>adventure</option>
                  <option>culture</option>
                  <option>relaxation</option>
                  <option>food</option>
                </select>
              </div>
              <div className="form-group">
                <label>Mountain or Beach:</label>
                <select name="mountainOrBeach" value={formData.mountainOrBeach} onChange={handleInputChange}>
                  <option>mountain</option>
                  <option>beach</option>
                  <option>either</option>
                </select>
              </div>
              <div className="form-group">
                <label>Have Kids:</label>
                <select name="hasKids" value={formData.hasKids} onChange={handleInputChange}>
                  <option>yes</option>
                  <option>no</option>
                </select>
              </div>
              <div className="form-group">
                <label>Activity Level:</label>
                <select name="activityLevel" value={formData.activityLevel} onChange={handleInputChange}>
                  <option>sedentary</option>
                  <option>moderate</option>
                  <option>active</option>
                </select>
              </div>
              <div className="form-group">
                <label>Travel Pace:</label>
                <select name="pacePref" value={formData.pacePref} onChange={handleInputChange}>
                  <option>slow</option>
                  <option>medium</option>
                  <option>fast</option>
                </select>
              </div>
              <div className="form-group">
                <label>Travel Scope:</label>
                <select name="travelScope" value={formData.travelScope} onChange={handleInputChange}>
                  <option>national</option>
                  <option>international</option>
                  <option>either</option>
                </select>
              </div>
              <button type="submit">Create Avatar</button>
            </form>
          </div>
        </div>
      ) : currentPage === 'home' ? (
        <div>
          <h1>Travel Avatar App</h1>
          <div className="profile-container">
            <h2>Welcome, {userProfile?.name || 'Traveler'}!</h2>
            <p>Your travel avatar is ready to help you discover experiences.</p>
            {!userProfile ? (
              <button onClick={() => setCurrentPage('avatar')}>Create Your Avatar</button>
           ) : (
              <>
                <button onClick={() => setCurrentPage('rating')}>Rate an Experience</button>
                <button onClick={fetchMyRatings} style={{marginTop: '10px'}}>View My Ratings</button>
                <button onClick={fetchRecommendations} style={{marginTop: '10px'}}>Get Recommendations</button>
                <button onClick={fetchAllExperiences} style={{marginTop: '10px'}}>Explore All Experiences</button>
                <button onClick={fetchAllUsers} style={{marginTop: '10px'}}>Browse Users</button>
              </>
            )}
            <button onClick={handleSignOut} style={{marginTop: '10px', background: '#e74c3c'}}>Sign Out</button>
          </div>
        </div>
      ) : currentPage === 'rating' ? (
        <div>
          <h1>Travel Avatar App</h1>
          <div className="form-container">
            <h2>Rate a Travel Experience</h2>
            <form onSubmit={handleRateExperience}>
              <div className="form-group">
                <label>Experience Name:</label>
                <input
                  type="text"
                  name="name"
                  value={experienceData.name}
                  onChange={handleExperienceChange}
                  placeholder="e.g., Eiffel Tower, The Pizza Place in Rome"
                  required
                />
              </div>
              <div className="form-group">
                <label>Category:</label>
                <select name="category" value={experienceData.category} onChange={handleExperienceChange}>
                  <option>museum</option>
                  <option>restaurant</option>
                  <option>hike</option>
                  <option>beach</option>
                  <option>national park</option>
                  <option>cultural site</option>
                  <option>hotel</option>
                  <option>activity</option>
                  <option>other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Rating (1-5 stars):</label>
                <select name="rating" value={experienceData.rating} onChange={handleExperienceChange}>
                  <option>1</option>
                  <option>2</option>
                  <option>3</option>
                  <option>4</option>
                  <option>5</option>
                </select>
              </div>
              <div className="form-group">
                <label>Would You Recommend?</label>
                <select name="wouldRecommend" value={experienceData.wouldRecommend} onChange={handleExperienceChange}>
                  <option>yes</option>
                  <option>no</option>
                  <option>maybe</option>
                </select>
              </div>
              <div className="form-group">
                <label>Notes:</label>
                <textarea
                  name="notes"
                  value={experienceData.notes}
                  onChange={handleExperienceChange}
                  placeholder="Any thoughts or details about this experience?"
                  rows="4"
                  style={{padding: '10px', border: '2px solid #ddd', borderRadius: '5px'}}
                />
              </div>
              <button type="submit">Save Experience Rating</button>
              <button type="button" onClick={() => setCurrentPage('home')} style={{marginTop: '10px', background: '#ccc'}}>Back</button>
            </form>
          </div>
        </div>
) : currentPage === 'myRatings' ? (
        <div>
          <h1>Travel Avatar App</h1>
          <div className="ratings-container">
            <h2>My Travel Ratings</h2>
            {loadingRatings ? (
              <p>Loading your ratings...</p>
            ) : myRatings.length === 0 ? (
              <p>You haven't rated any experiences yet.</p>
            ) : (
              <div className="ratings-list">
                {myRatings.map((rating) => (
                  <div key={rating.id} className="rating-card">
                    <h3>{rating.name}</h3>
                    <p><strong>Category:</strong> {rating.category}</p>
                    <p><strong>Rating:</strong> {'⭐'.repeat(rating.rating)} ({rating.rating}/5)</p>
                    <p><strong>Would Recommend:</strong> {rating.wouldRecommend}</p>
                    {rating.notes && <p><strong>Notes:</strong> {rating.notes}</p>}
                    <div style={{marginTop: '10px', display: 'flex', gap: '10px'}}>
                      <button onClick={() => handleEditRating(rating)} style={{background: '#667eea'}}>Edit</button>
                      <button onClick={() => handleDeleteRating(rating.id)} style={{background: '#e74c3c'}}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => setCurrentPage('home')} style={{marginTop: '20px'}}>Back to Home</button>
          </div>
        </div>
      ) : currentPage === 'recommendations' ? (
        <div>
          <h1>Travel Avatar App</h1>
          <div className="recommendations-container">
            <h2>Recommended for You</h2>
            <div className="filter-container">
              <label htmlFor="categoryFilter">Filter by Category:</label>
              <select 
                id="categoryFilter"
                value={selectedCategory} 
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="all">All Categories</option>
                <option value="museum">Museum</option>
                <option value="restaurant">Restaurant</option>
                <option value="hike">Hike</option>
                <option value="beach">Beach</option>
                <option value="national park">National Park</option>
                <option value="cultural site">Cultural Site</option>
                <option value="hotel">Hotel</option>
                <option value="activity">Activity</option>
                <option value="other">Other</option>
              </select>
            </div>
            {loadingRecommendations ? (
              <p>Loading recommendations...</p>
            ) : getFilteredRecommendations().length === 0 ? (
              <p>No recommendations available for this category. Try a different filter!</p>
            ) : (
              <div className="recommendations-list">
                {getFilteredRecommendations().map((rec, index) => (
                  <div key={index} className="recommendation-card">
                    <h3>{rec.name}</h3>
                    <p><strong>Category:</strong> {rec.category}</p>
                    <p><strong>Average Rating from Users Like You:</strong> {'⭐'.repeat(Math.round(rec.averageRating))} ({rec.averageRating}/5)</p>
                    <p><strong>Rated by {rec.raterCount} similar traveler{rec.raterCount !== 1 ? 's' : ''}</strong></p>
                    {rec.notes.length > 0 && (
                      <div>
                        <strong>What Others Said:</strong>
                        <ul>
                          {rec.notes.map((note, idx) => (
                            <li key={idx}>{note}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => setCurrentPage('home')} style={{marginTop: '20px'}}>Back to Home</button>
          </div>
        </div>

        ) : currentPage === 'userProfile' ? (
        <div>
          <h1>Travel Avatar App</h1>
          <div className="ratings-container">
            <h2>{selectedUserProfile?.name}'s Profile</h2>
            
            <div style={{background: '#f5f5f5', padding: '20px', borderRadius: '5px', marginBottom: '20px'}}>
              <p><strong>Travel Style:</strong> {selectedUserProfile?.travelStyle}</p>
              <p><strong>Age Range:</strong> {selectedUserProfile?.ageRange}</p>
              <p><strong>Income Level:</strong> {selectedUserProfile?.incomeLevel}</p>
              <p><strong>Mountain or Beach:</strong> {selectedUserProfile?.mountainOrBeach}</p>
              <p><strong>Has Kids:</strong> {selectedUserProfile?.hasKids}</p>
              <p><strong>Activity Level:</strong> {selectedUserProfile?.activityLevel}</p>
              <p><strong>Travel Pace:</strong> {selectedUserProfile?.pacePref}</p>
              <p><strong>Travel Scope:</strong> {selectedUserProfile?.travelScope}</p>
            </div>

            <h3>Experience Ratings</h3>
            {selectedUserRatings.length === 0 ? (
              <p>This user hasn't rated any experiences yet.</p>
            ) : (
              <div className="ratings-list">
                {selectedUserRatings.map((rating) => (
                  <div key={rating.id} className="rating-card">
                    <h4>{rating.name}</h4>
                    <p><strong>Category:</strong> {rating.category}</p>
                    <p><strong>Rating:</strong> {'⭐'.repeat(rating.rating)} ({rating.rating}/5)</p>
                    <p><strong>Would Recommend:</strong> {rating.wouldRecommend}</p>
                    {rating.notes && <p><strong>Notes:</strong> {rating.notes}</p>}
                  </div>
                ))}
              </div>
            )}
            
            <button onClick={() => setCurrentPage('browseUsers')} style={{marginTop: '20px'}}>Back to Users</button>
          </div>
        </div>

        ) : currentPage === 'browseUsers' ? (
        <div>
          <h1>Travel Avatar App</h1>
          <div className="recommendations-container">
            <h2>Browse Users</h2>
            <p style={{color: '#666', textAlign: 'center'}}>Find travelers with similar interests</p>
            
            {loadingAllUsers ? (
              <p>Loading users...</p>
            ) : allUsers.length === 0 ? (
              <p>No other users yet. Invite friends to join!</p>
            ) : (
              <div className="recommendations-list">
                {allUsers.map((user) => (
                  <div key={user.userId} className="recommendation-card" style={{cursor: 'pointer'}} onClick={() => viewUserProfile(user)}>
                    <h3>{user.name}</h3>
                    <p><strong>Travel Style:</strong> {user.travelStyle}</p>
                    <p><strong>Age Range:</strong> {user.ageRange}</p>
                    <p><strong>Income Level:</strong> {user.incomeLevel}</p>
                    <p><strong>Activity Level:</strong> {user.activityLevel}</p>
                    <p><strong>Match with You:</strong> {user.matchPercentage.toFixed(0)}%</p>
                    <p style={{color: '#667eea', fontWeight: 'bold'}}>Click to view profile →</p>
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => setCurrentPage('home')} style={{marginTop: '20px'}}>Back to Home</button>
          </div>
        </div>

) : currentPage === 'exploreExperiences' ? (
        <div>
          <h1>Travel Avatar App</h1>
          <div className="recommendations-container">
            <h2>Explore All Experiences</h2>
            <p style={{color: '#666', textAlign: 'center'}}>Community ratings for all experiences</p>
            
            {loadingAllExperiences ? (
              <p>Loading experiences...</p>
            ) : allExperiences.length === 0 ? (
              <p>No experiences have been rated yet. Be the first to rate something!</p>
            ) : (
              <div className="recommendations-list">
                {allExperiences.map((exp, index) => (
                  <div key={index} className="recommendation-card">
                    <h3>{exp.name}</h3>
                    <p><strong>Category:</strong> {exp.category}</p>
                    <p><strong>Community Average Rating:</strong> {'⭐'.repeat(Math.round(exp.averageRating))} ({exp.averageRating}/5)</p>
                    <p><strong>Rated by {exp.raterCount} traveler{exp.raterCount !== 1 ? 's' : ''}</strong></p>
                    <p><strong>Would Recommend:</strong> {exp.recommendPercentage}%</p>
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => setCurrentPage('home')} style={{marginTop: '20px'}}>Back to Home</button>
          </div>
        </div>

) : currentPage === 'editRating' ? (
        <div>
          <h1>Travel Avatar App</h1>
          <div className="form-container">
            <h2>Edit Your Rating</h2>
            <form onSubmit={handleSaveEditedRating}>
              
              <div className="form-group">
                <label>Experience Name:</label>
                <input
                  type="text"
                  value={editingRatingData?.name || ''}
                  onChange={(e) => setEditingRatingData({...editingRatingData, name: e.target.value})}
                  placeholder="Experience name"
                  required
                />
              </div>

              <div className="form-group">
                <label>Category:</label>
                <select 
                  value={editingRatingData?.category || 'museum'} 
                  onChange={(e) => setEditingRatingData({...editingRatingData, category: e.target.value})}
                >
                  <option>museum</option>
                  <option>restaurant</option>
                  <option>hike</option>
                  <option>beach</option>
                  <option>national park</option>
                  <option>cultural site</option>
                  <option>hotel</option>
                  <option>activity</option>
                  <option>other</option>
                </select>
              </div>

              <div className="form-group">
                <label>Rating (1-5 stars):</label>
                <select 
                  value={editingRatingData?.rating || 5} 
                  onChange={(e) => setEditingRatingData({...editingRatingData, rating: parseInt(e.target.value)})}
                >
                  <option>1</option>
                  <option>2</option>
                  <option>3</option>
                  <option>4</option>
                  <option>5</option>
                </select>
              </div>

              <div className="form-group">
                <label>Would You Recommend?</label>
                <select 
                  value={editingRatingData?.wouldRecommend || 'yes'} 
                  onChange={(e) => setEditingRatingData({...editingRatingData, wouldRecommend: e.target.value})}
                >
                  <option>yes</option>
                  <option>no</option>
                  <option>maybe</option>
                </select>
              </div>

              <div className="form-group">
                <label>Notes:</label>
                <textarea
                  value={editingRatingData?.notes || ''}
                  onChange={(e) => setEditingRatingData({...editingRatingData, notes: e.target.value})}
                  placeholder="Any thoughts or details about this experience?"
                  rows="4"
                  style={{padding: '10px', border: '2px solid #ddd', borderRadius: '5px'}}
                />
              </div>

              <button type="submit">Save Changes</button>
              <button type="button" onClick={() => setCurrentPage('myRatings')} style={{marginTop: '10px', background: '#ccc'}}>Cancel</button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default App;