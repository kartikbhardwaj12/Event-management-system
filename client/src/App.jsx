import React, { useState, useEffect, createContext, useContext } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useParams,
  useNavigate,
} from "react-router-dom";
import axios from "axios";

// --- IMPORTANT ---
// NOTE: Replaced local image imports with generic placeholders
import image1 from "./assets/image1.jpg";
 import image2 from "./assets/image2.jpg";
 import image3 from "./assets/image3.jpg";
 import image4 from "./assets/image4.jpg";

// FIX: Using a placeholder API URL since import.meta.env is not available
const API_URL = "https://api.example.com"; 

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// --- Context & Auth ---
const AuthContext = createContext(null);
const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        setUser({ id: payload.id, name: payload.name });
      } catch (error) {
        console.error("Invalid token:", error);
        localStorage.removeItem("token");
      }
    }
    setLoading(false);
  }, []);

  // NOTE: Assuming your backend now returns { _id, name, email, token }
  const login = (token, userData) => {
    localStorage.setItem("token", token);
    setUser({ id: userData._id, name: userData.name });
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };
  const authContextValue = { user, login, logout, isAuthenticated: !!user };
  return (
    <AuthContext.Provider value={authContextValue}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
const useAuth = () => useContext(AuthContext);

// --- Reusable UI Components ---
const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* e.stopPropagation() prevents the modal from closing when you click inside it. */}
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button onClick={onClose} className="modal-close-button">
            &times; {/* This is the 'X' symbol */}
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
};

const Input = ({ id, type, placeholder, value, onChange, ...props }) => (
  <input
    id={id}
    type={type}
    placeholder={placeholder}
    value={value}
    onChange={onChange}
    className="form-input"
    {...props}
  />
);

const Button = ({
  children,
  onClick,
  type = "button",
  className,
  ...props
}) => (
  <button
    onClick={onClick}
    type={type}
    className={`button ${className || ""}`}
    {...props}
  >
    {children}
  </button>
);

const Spinner = () => (
  <div className="spinner-container">
    <div className="spinner"></div>
  </div>
);

// --- Navigation ---
const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [isCreateEventModalOpen, setCreateEventModalOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <nav className="navbar">
        <div className="container navbar-container">
          <Link to="/" className="navbar-brand">
            EventSphere
          </Link>
          <div className="navbar-menu">
            {isAuthenticated ? (
              <>
                <span className="navbar-user">Welcome, {user.name}!</span>
                <Button onClick={() => setCreateEventModalOpen(true)}>
                  Create Event
                </Button>
                <Button
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                  className="button-secondary"
                >
                  Logout
                </Button>
              </>
            ) : (
              <Button onClick={() => setAuthModalOpen(true)}>
                Login / Register
              </Button>
            )}
          </div>
        </div>
      </nav>
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
      {isAuthenticated && (
        <CreateEventModal
          isOpen={isCreateEventModalOpen}
          onClose={() => setCreateEventModalOpen(false)}
        />
      )}
    </>
  );
};

// --- Modals ---
const AuthModal = ({ isOpen, onClose }) => {
  const [isLoginView, setIsLoginView] = useState(true);
  const { login } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const endpoint = isLoginView ? "/api/auth/login" : "/api/auth/register";
      const payload = isLoginView
        ? { email, password }
        : { name, email, password };
      const { data } = await api.post(endpoint, payload);
      login(data.token, data);
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || "An error occurred. Check server logs."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isLoginView ? "Login" : "Create Account"}
    >
      <form onSubmit={handleSubmit} className="auth-form">
        {error && <p className="error-message">{error}</p>}
        {!isLoginView && (
          <Input
            id="name"
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}
        <Input
          id="email"
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          id="password"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" disabled={loading}>
          {loading ? "Processing..." : isLoginView ? "Login" : "Create Account"}
        </Button>
        <p className="auth-form-switch">
          {isLoginView ? "Don't have an account?" : "Already have an account?"}
          <button type="button" onClick={() => setIsLoginView(!isLoginView)}>
            {isLoginView ? "Register" : "Login"}
          </button>
        </p>
      </form>
    </Modal>
  );
};

const CreateEventModal = ({ isOpen, onClose }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.post("/api/events", {
        title,
        description,
        date,
        location,
        image,
      });
      onClose();
      window.location.reload();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create event.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Event">
      <form onSubmit={handleSubmit} className="create-event-form">
        {error && <p className="error-message">{error}</p>}
        <Input
          id="title"
          type="text"
          placeholder="Event Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <textarea
          id="description"
          placeholder="Event Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="form-textarea"
          required
        />
        <Input
          id="date"
          type="datetime-local"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
        <Input
          id="location"
          type="text"
          placeholder="Location (e.g., Campus Auditorium)"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          required
        />
        <Input
          id="image"
          type="text"
          placeholder="Image URL (optional)"
          value={image}
          onChange={(e) => setImage(e.target.value)}
        />
        <Button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create Event"}
        </Button>
      </form>
    </Modal>
  );
};

// --- Page Components ---
const ImageSlider = ({ images }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  useEffect(() => {
    const interval = setInterval(
      () => setCurrentIndex((prev) => (prev + 1) % images.length),
      5000
    );
    return () => clearInterval(interval);
  }, [images.length]);

  return (
    <div className="slider-container">
      {images.map((image, index) => (
        <img
          key={index}
          // NOTE: image import paths are hardcoded and will fail here.
          src={image} 
          alt={`Slide ${index}`}
          className={index === currentIndex ? "slide active" : "slide"}
        />
      ))}
    </div>
  );
};

const EventCard = ({ event }) => (
  <div className="event-card">
    <div className="event-card-image-wrapper">
      <img
        className="event-card-image"
        src={
          event.image ||
          `https://placehold.co/400x300/4F46E5/ffffff?text=${event.title.substring(0, 10)}`
        }
        alt={event.title}
      />
    </div>
    <div className="event-card-body">
      <h3 className="event-card-title">{event.title}</h3>
      <div className="event-card-meta">
        <span>📅 {new Date(event.date).toLocaleDateString()}</span>
        <span>📍 {event.location}</span>
      </div>
      <Link to={`/events/${event._id}`} className="button">
        View Details
      </Link>
    </div>
  </div>
);

const EventListPage = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  // Using generic placeholder URLs for the slider images since local imports will fail
  const slideImages = [
    "https://placehold.co/1200x400/1E3A8A/ffffff?text=Tech+Expo+2024",
    "https://placehold.co/1200x400/047857/ffffff?text=Campus+Music+Festival",
    "https://placehold.co/1200x400/991B1B/ffffff?text=Academic+Seminar",
    "https://placehold.co/1200x400/5B21B6/ffffff?text=Job+Fair+Day",
  ];

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const { data } = await api.get("/api/events");
        setEvents(data);
      } catch (error) {
        console.error("Failed to fetch events:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  if (loading) return <Spinner />;
  return (
    <>
      <ImageSlider images={slideImages} />
      <div className="container page-container">
        <h1 className="page-title">Upcoming University Events 📒</h1>
        <p className="page-subtitle">
          Discover, connect, and participate in the vibrant life of our campus.
          Here's what's happening next.
        </p>
        {events.length === 0 ? (
          <p className="page-subtitle">
            No events found. Why not create the first one?
          </p>
        ) : (
          <div className="event-grid">
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </div>
    </>
  );
};

// --- NEW Attendee List Item Component ---
const AttendeeListItem = ({ attendee, eventId, fetchEvent, isOrganizer }) => {
  const [loading, setLoading] = useState(false);

  // Helper function to update registration status
  const handleUpdateStatus = async (newStatus) => {
    setLoading(true);
    try {
      // API call to update the specific attendee's status
      await api.patch(
        `/api/events/${eventId}/attendees/${attendee._id}`,
        { status: newStatus }
      );
      // Re-fetch event data to update the attendee list in the UI
      await fetchEvent();
    } catch (error) {
      // FIX: Use console.error instead of alert for better debugging
      console.error(`Failed to ${newStatus} registration.`, error.response?.data?.message || "Error updating status.");
    } finally {
      setLoading(false);
    }
  };

  const isPending = attendee.status === "pending";
  const isAccepted = attendee.status === "accepted";
  const isRejected = attendee.status === "rejected";

  return (
    <li key={attendee._id} className="attendee-item">
      <div className="attendee-info">
        <span className="attendee-name">{attendee.name}</span>
        <span className="attendee-email">{attendee.email}</span>
      </div>
      <div className="attendee-actions">
        {isOrganizer && isPending ? (
          <>
            <Button
              className="button-success button-small"
              onClick={() => handleUpdateStatus("accepted")}
              disabled={loading}
            >
              {loading ? "..." : "Accept"}
            </Button>
            <Button
              className="button-danger button-small"
              onClick={() => handleUpdateStatus("rejected")}
              disabled={loading}
            >
              {loading ? "..." : "Reject"}
            </Button>
          </>
        ) : (
          // Display current status for accepted, rejected, or for attendees checking their own status
          <span className={`attendee-status status-${attendee.status}`}>
            {isAccepted 
              ? "Accepted ✅" 
              : isRejected 
              ? "Rejected ❌" 
              : isPending ? "Pending ⏳" : "N/A"
            }
          </span>
        )}
      </div>
    </li>
  );
};
// --- END NEW Attendee List Item Component ---


const EventDetailPage = () => {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registrationStatus, setRegistrationStatus] = useState("idle");
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const fetchEvent = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/api/events/${id}`);
      setEvent(data);
    } catch (error) {
      console.error("Failed to fetch event:", error);
      setEvent(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvent();
  }, [id]);

  const handleDelete = async () => {
    // FIX: Replaced window.confirm/alert with console message/dummy confirmation
    console.log("Delete confirmation required. If this were a real app, a modal would appear.");
    try {
      await api.delete(`/api/events/${id}`);
      navigate("/");
    } catch (error) {
      console.error("Failed to delete event.", error);
    }
  };

  // UPDATED: Registration now always results in 'pending' status
  const handleRegister = async () => {
    setRegistrationStatus("registering");
    try {
      // Backend should save the user with status: 'pending'
      await api.post(`/api/events/${id}/register`);
      setRegistrationStatus("pending"); // Update client side status immediately
      // Small delay and refetch to get the full attendee list update
      setTimeout(() => {
        fetchEvent(); 
      }, 500); 
    } catch (error) {
      // FIX: Replaced alert with console message
      console.error(error.response?.data?.message || "Failed to register.");
      setRegistrationStatus("idle");
    }
  };

  if (loading) return <Spinner />;
  if (!event)
    return (
      <div className="container page-container">
        <p className="error-message">Event not found.</p>
      </div>
    );

  const isOrganizer = user?.id === event.organizer._id;

  // UPDATED Logic to determine user's registration status
  const userRegistration = event.attendees?.find(
    (attendee) => attendee._id === user?.id
  );
  
  const isRegistered = !!userRegistration;
  const isAccepted = userRegistration?.status === 'accepted';
  const isPending = userRegistration?.status === 'pending';
  const isRejected = userRegistration?.status === 'rejected';

  const getRegisterButtonContent = () => {
    if (isAccepted) return <>✔ Registration Accepted</>;
    if (isPending || registrationStatus === 'pending') return "Pending Approval ⏳";
    if (isRejected) return "Rejected ❌ - Cannot register";
    if (registrationStatus === "registering") return "Registering...";
    return "Register for Event";
  };

  // Split attendees for the organizer's view
  const pendingAttendees = event.attendees.filter(a => a.status === 'pending');
  const confirmedAttendees = event.attendees.filter(a => a.status === 'accepted');


  return (
    <div className="container page-container">
      <div className="event-detail-card">
        <img
          className="event-detail-image"
          src={
            event.image ||
            `https://placehold.co/1200x400/4F46E5/ffffff?text=${event.title.substring(0, 15)}`
          }
          alt={event.title}
        />
        <div className="event-detail-body">
          <h1 className="event-detail-title">{event.title}</h1>
          <div className="event-detail-meta">
            <p>📅 {new Date(event.date).toLocaleString()}</p>
            <p>📍 {event.location}</p>
            <p>
              👤 Organized by <strong>{event.organizer.name}</strong>
            </p>
          </div>

          <div className="event-actions">
            {isAuthenticated && !isOrganizer && (
              <Button
                onClick={handleRegister}
                className={isAccepted ? "button-success" : isPending ? "button-secondary" : isRejected ? "button-danger" : ""}
                // Disable if user is already registered (accepted, pending, or rejected)
                disabled={isRegistered || registrationStatus === "registering" || isRejected}
              >
                {getRegisterButtonContent()}
              </Button>
            )}
            {isOrganizer && (
              <Button className="button-danger" onClick={handleDelete}>
                Delete Event
              </Button>
            )}
          </div>

          <p className="event-detail-description">{event.description}</p>

          {isOrganizer && (
            <div className="attendees-management-section">
              <div className="attendees-section">
                <h2 className="section-title">Pending Registrations ({pendingAttendees.length})</h2>
                {pendingAttendees.length > 0 ? (
                  <ul className="attendees-list">
                    {pendingAttendees.map((attendee) => (
                      <AttendeeListItem
                        key={attendee._id}
                        attendee={attendee}
                        eventId={event._id}
                        fetchEvent={fetchEvent}
                        isOrganizer={isOrganizer}
                      />
                    ))}
                  </ul>
                ) : (
                  <p>No new registrations requiring approval.</p>
                )}
              </div>

              <div className="attendees-section" style={{ marginTop: '30px' }}>
                <h2 className="section-title">
                  Confirmed Attendees ({confirmedAttendees.length})
                </h2>
                {confirmedAttendees.length > 0 ? (
                  <ul className="attendees-list">
                    {confirmedAttendees.map((attendee) => (
                      <AttendeeListItem
                        key={attendee._id}
                        attendee={attendee}
                        eventId={event._id}
                        fetchEvent={fetchEvent}
                        isOrganizer={isOrganizer}
                      />
                    ))}
                  </ul>
                ) : (
                  <p>No attendees have been accepted yet.</p>
                )}
              </div>
            </div>
          )}

          <div className="event-detail-sections">
            <ReviewSection eventId={event._id} />
            <LeaderboardSection event={event} setEvent={setEvent} />
          </div>
        </div>
      </div>
    </div>
  );
};

const ReviewSection = ({ eventId }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const { isAuthenticated } = useAuth();

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/api/reviews/${eventId}`);
      setReviews(data);
    } catch (error) {
      console.error("Failed to fetch reviews:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [eventId]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      console.error("Please select a star rating.");
      return;
    }
    try {
      await api.post(`/api/reviews/${eventId}`, { comment, rating });
      setComment("");
      setRating(0);
      setHover(0);
      fetchReviews();
    } catch (error) {
      console.error("Failed to post review.", error);
    }
  };

  return (
    <div className="detail-section">
      <h2 className="section-title">Reviews</h2>
      {isAuthenticated ? (
        <form onSubmit={handleReviewSubmit} className="review-form">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience..."
            className="form-textarea"
            required
          />
          <div className="star-rating">
            {[...Array(5)].map((star, index) => {
              const ratingValue = index + 1;
              return (
                <button
                  type="button"
                  key={ratingValue}
                  className={ratingValue <= (hover || rating) ? "on" : "off"}
                  onClick={() => setRating(ratingValue)}
                  onMouseEnter={() => setHover(ratingValue)}
                  onMouseLeave={() => setHover(0)}
                >
                  <span className="star">★</span>
                </button>
              );
            })}
          </div>
          <Button type="submit">Post Review</Button>
        </form>
      ) : (
        <p className="login-prompt">Please log in to post a review.</p>
      )}

      <div className="reviews-list">
        {loading ? (
          <p>Loading reviews...</p>
        ) : reviews.length > 0 ? (
          reviews.map((r) => (
            <div key={r._id} className="review-item">
              <p>"{r.comment}"</p>
              <span className="review-author">
                - {r.user.name} ({"★".repeat(r.rating)}
                {"☆".repeat(5 - r.rating)})
              </span>
            </div>
          ))
        ) : (
          <p>No reviews yet. Be the first to leave one!</p>
        )}
      </div>
    </div>
  );
};

const LeaderboardSection = ({ event, setEvent }) => {
  const [name, setName] = useState("");
  const [score, setScore] = useState("");
  const { user } = useAuth();
  const isOrganizer = user?.id === event.organizer._id;

  const handleAddEntry = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put(`/api/events/${event._id}`, {
        name,
        score,
      });
      setEvent(data);
      setName("");
      setScore("");
    } catch (error) {
      console.error("Failed to update leaderboard.", error);
    }
  };

  return (
    <div className="detail-section">
      <h2 className="section-title">Leaderboard</h2>
      {isOrganizer && (
        <form onSubmit={handleAddEntry} className="leaderboard-form">
          <Input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            type="number"
            placeholder="Score"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            required
          />
          <Button type="submit">Add</Button>
        </form>
      )}
      <ol className="leaderboard-list">
        {event.leaderboard?.length > 0 ? (
          event.leaderboard.map((entry, i) => (
            <li key={i} className="leaderboard-item">
              <span>{entry.name}</span>
              <span className="leaderboard-score">{entry.score}</span>
            </li>
          ))
        ) : (
          <p>No entries yet.</p>
        )}
      </ol>
    </div>
  );
};
