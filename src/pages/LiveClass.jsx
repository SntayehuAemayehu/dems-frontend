import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Modal } from 'antd';
import toast from 'react-hot-toast';
import {
    AlertCircle, Hand, HandMetal, MessageSquare, Mic, MicOff, Monitor,
    PhoneOff, Play, Send, Square, Users, Video, VideoOff, Wifi, WifiOff,
    X
} from 'lucide-react';
import api, { getWebSocketUrl } from '../api/api';
import { saveAttendanceSession, saveClassRecording } from '../utils/liveClassStorage';

const formatTime = (date) => new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit'
}).format(date);

const LiveClass = () => {
    const { courseId } = useParams();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.auth || {});
    const isTeacher = user?.role === 'TEACHER';
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(true);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(false);
    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [isHandRaised, setIsHandRaised] = useState(false);
    const [raisedHands, setRaisedHands] = useState([]);
    const [messages, setMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [showChat, setShowChat] = useState(false);
    const [participants, setParticipants] = useState([]);
    const [remoteStreams, setRemoteStreams] = useState({});
    const [audioPlaybackBlocked, setAudioPlaybackBlocked] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [error, setError] = useState('');

    const localVideoRef = useRef(null);
    const messagesEndRef = useRef(null);
    const wsRef = useRef(null);
    const localStreamRef = useRef(null);
    const screenStreamRef = useRef(null);
    const peersRef = useRef(new Map());
    const pendingCandidatesRef = useRef(new Map());
    const participantsRef = useRef([]);
    const mountedRef = useRef(false);
    const reconnectTimerRef = useRef(null);
    const heartbeatRef = useRef(null);
    const recorderRef = useRef(null);
    const recordingChunksRef = useRef([]);
    const recordingFrameRef = useRef(null);
    const recordingStartedAtRef = useRef(null);
    const videoElementsRef = useRef(new Map());
    const recordingAudioContextRef = useRef(null);
    const recordingAudioDestinationRef = useRef(null);
    const recordedAudioTrackIdsRef = useRef(new Set());
    const remoteAudioElementsRef = useRef(new Map());
    const sessionRef = useRef(null);
    const startLiveRequestRef = useRef(null);
    const leavingRef = useRef(false);
    const connectionAttemptsRef = useRef(0);
    const currentUserId = String(user?.id ?? '');
    const className = `Course ${courseId}`;
    participantsRef.current = participants;

    const sendSocketMessage = useCallback((message) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify(message));
            return true;
        }
        return false;
    }, []);

    const enableRemoteAudio = useCallback(async () => {
        try {
            await Promise.all([...remoteAudioElementsRef.current.values()].map((element) => element.play()));
            setAudioPlaybackBlocked(false);
        } catch (audioError) {
            console.error('Could not play live class audio:', audioError);
            toast.error('Class audio could not be started. Check your browser audio settings.');
        }
    }, []);

    const addRecordingAudioStream = useCallback((stream) => {
        const audioContext = recordingAudioContextRef.current;
        const destination = recordingAudioDestinationRef.current;
        if (!audioContext || !destination) return;
        stream.getAudioTracks().forEach((track) => {
            if (recordedAudioTrackIdsRef.current.has(track.id)) return;
            try {
                audioContext.createMediaStreamSource(new MediaStream([track])).connect(destination);
                recordedAudioTrackIdsRef.current.add(track.id);
            } catch (audioError) {
                console.error('Could not include a participant audio track in the recording:', audioError);
            }
        });
    }, []);

    const saveSession = useCallback((updates = {}) => {
        if (!isTeacher || !sessionRef.current) return;
        const nextSession = { ...sessionRef.current, ...updates };
        sessionRef.current = nextSession;
        try {
            saveAttendanceSession(nextSession);
        } catch (storageError) {
            console.error('Could not save attendance:', storageError);
            toast.error('Attendance could not be saved in this browser.');
        }
    }, [isTeacher]);

    const closePeer = useCallback((peerId) => {
        const peer = peersRef.current.get(String(peerId));
        if (peer) peer.close();
        peersRef.current.delete(String(peerId));
        pendingCandidatesRef.current.delete(String(peerId));
        setRemoteStreams((current) => {
            const next = { ...current };
            delete next[String(peerId)];
            return next;
        });
    }, []);
    const createPeer = useCallback((peerId, peerName, addLocalTracks = true) => {
        const id = String(peerId);
        if (!id || id === currentUserId) return null;

        const peer = new RTCPeerConnection({
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ],
            iceCandidatePoolSize: 5
        });

        // ✅ CRITICAL FIX: Ensure the local tracks (camera/mic) are added IMMEDIATELY
        if (addLocalTracks && localStreamRef.current) {
            const tracks = [
                ...localStreamRef.current.getAudioTracks(),
                ...localStreamRef.current.getVideoTracks()
            ];
            tracks.forEach((track) => {
                peer.addTrack(track, localStreamRef.current);
            });
        }

        peer.ontrack = (event) => {
            const stream = event.streams?.[0];
            if (stream) {
                setRemoteStreams((current) => ({ ...current, [id]: stream }));
            }
        };

        peer.onicecandidate = (event) => {
            if (event.candidate) {
                sendSocketMessage({
                    type: 'ice_candidate',
                    candidate: event.candidate,
                    sender_id: currentUserId,
                    target_id: id
                });
            }
        };

        peer.onconnectionstatechange = () => {
            if (['failed', 'closed'].includes(peer.connectionState)) closePeer(id);
        };

        peersRef.current.set(id, peer);
        return peer;
    }, [closePeer, currentUserId, sendSocketMessage]);


    const makeOffer = useCallback(async (participant) => {
        console.log("🚀 makeOffer called for:", participant.user);
        if (peersRef.current.has(String(participant.user_id))) return;
        const peer = createPeer(participant.user_id, participant.user);
        if (!peer) return;
        
        try {
            const offer = await peer.createOffer();
            await peer.setLocalDescription(offer);
            sendSocketMessage({
                type: 'offer',
                offer,
                sender_id: currentUserId,
                target_id: String(participant.user_id)
            });
        } catch (err) {
            console.error('Error making offer:', err);
        }
    }, [createPeer, currentUserId, sendSocketMessage]);

    const flushPendingCandidates = useCallback(async (peerId, peer) => {
        const candidates = pendingCandidatesRef.current.get(peerId) || [];
        pendingCandidatesRef.current.delete(peerId);
        for (const candidate of candidates) {
            try {
                await peer.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (error) {
                console.warn('Error adding pending ICE candidate:', error);
            }
        }
    }, []);

     const handleSignal = useCallback(async (message) => {
        const signal = message.type === 'webrtc' ? message.data : message;
        if (!signal) return;

        const targetId = message.target_id ?? signal.target_id;
        if (targetId != null && String(targetId) !== currentUserId) return;

        const senderId = String(message.sender_id ?? signal.sender_id ?? '');
        if (!senderId || senderId === currentUserId) return;

        setParticipants((current) => current.some((participant) => participant.user_id === senderId)
            ? current
            : [...current, {
                user: message.sender || 'Participant',
                role: message.sender_role || (isTeacher ? 'STUDENT' : 'TEACHER'),
                user_id: senderId
            }]);

        // If it's an offer, create the peer and answer
        if (signal.type === 'offer') {
            const peer = createPeer(senderId, 'Teacher', false);
            if (!peer) return;

            try {
                // 1. Set the remote description (the phone's offer)
                await peer.setRemoteDescription(new RTCSessionDescription(signal.offer));
                await flushPendingCandidates(senderId, peer);

                // 2. Add local tracks (camera/mic) - CRITICAL for PC
                if (localStreamRef.current) {
                    const tracks = [
                        ...localStreamRef.current.getAudioTracks(),
                        ...localStreamRef.current.getVideoTracks()
                    ];
                    tracks.forEach((track) => {
                        const senders = peer.getSenders();
                        const hasTrack = senders.some(s => s.track === track);
                        if (!hasTrack) {
                            peer.addTrack(track, localStreamRef.current);
                        }
                    });
                }

                // 3. Create and send the answer back to the phone
                const answer = await peer.createAnswer();
                await peer.setLocalDescription(answer);

                sendSocketMessage({
                    type: 'answer',
                    answer,
                    sender_id: currentUserId,
                    target_id: senderId
                });
            } catch (error) {
                console.error('Error handling offer:', error);
            }
        } else if (signal.type === 'answer') {
            const peer = peersRef.current.get(senderId);
            if (peer && peer.signalingState === 'have-local-offer') {
                try {
                    await peer.setRemoteDescription(new RTCSessionDescription(signal.answer));
                    await flushPendingCandidates(senderId, peer);
                } catch (error) {
                    console.error('Error setting remote answer:', error);
                }
            }
        } else if (signal.type === 'ice_candidate' && signal.candidate) {
            const peer = peersRef.current.get(senderId);
            if (peer && peer.remoteDescription) {
                try {
                    await peer.addIceCandidate(new RTCIceCandidate(signal.candidate));
                } catch (error) {
                    console.warn('Error adding ICE candidate:', error);
                }
            } else {
                const pending = pendingCandidatesRef.current.get(senderId) || [];
                pending.push(signal.candidate);
                pendingCandidatesRef.current.set(senderId, pending);
            }
        }
    }, [createPeer, currentUserId, flushPendingCandidates, isTeacher, sendSocketMessage]);
       const handleMessage = useCallback((data) => {
        if (['webrtc', 'offer', 'answer', 'ice_candidate'].includes(data.type)) {
            handleSignal(data);
            return;
        }
        if (data.type === 'chat') {
            setMessages((current) => [...current, {
                id: `${Date.now()}-${Math.random()}`,
                text: data.message,
                sender: data.user,
                senderId: String(data.user_id),
                role: data.role,
                time: new Date()
            }]);
        } else if (data.type === 'user_join') {
            // ✅ FIX: Remove the target_id check. Process all user_joins.
            if (String(data.user_id) === currentUserId) return;

            const participant = {
                user: data.user || 'Participant',
                role: data.role || 'STUDENT',
                user_id: String(data.user_id)
            };
            
            setParticipants((current) => current.some((item) => item.user_id === participant.user_id)
                ? current
                : [...current, participant]);

            // The participant who joins second initiates; the backend currently
            // does not send an existing-participant list to a newly joined teacher.
            if (
                (isTeacher && participant.role === 'STUDENT') ||
                (!isTeacher && participant.role === 'TEACHER')
            ) {
                makeOffer(participant);
            }

            // ✅ RESTORED: Teacher attendance tracking
            if (isTeacher && participant.role === 'STUDENT') {
                const joinedAt = new Date();
                const attendees = sessionRef.current?.attendees || [];
                const currentAttendee = attendees.find((item) => item.userId === participant.user_id);
                const nextAttendee = {
                    userId: participant.user_id,
                    name: participant.user,
                    joinedAt: currentAttendee?.joinedAt || joinedAt.toISOString(),
                    leftAt: null
                };
                saveSession({
                    attendees: [
                        ...attendees.filter((item) => item.userId !== participant.user_id),
                        nextAttendee
                    ]
                });
            }
        } else if (data.type === 'user_leave') {
            const leavingId = String(data.user_id);
            setParticipants((current) => current.filter((item) => item.user_id !== leavingId));
            setRaisedHands((current) => current.filter((item) => item.user_id !== leavingId));
            closePeer(leavingId);
            if (isTeacher) {
                const attendees = sessionRef.current?.attendees || [];
                const attendee = attendees.find((item) => item.userId === leavingId);
                if (attendee) {
                    saveSession({
                        attendees: attendees.map((item) => item.userId === leavingId
                            ? { ...item, leftAt: new Date().toISOString() }
                            : item)
                    });
                }
            }
        } else if (data.type === 'hand_raise') {
            setRaisedHands((current) => current.some((item) => String(item.user_id) === String(data.user_id))
                ? current
                : [...current, { user: data.user, user_id: String(data.user_id) }]);
        } else if (data.type === 'hand_lower') {
            setRaisedHands((current) => current.filter((item) => String(item.user_id) !== String(data.user_id)));
        } else if (data.type === 'student_removed' && String(data.target_id) === currentUserId) {
            toast.error('The teacher removed you from this class.');
            wsRef.current?.close(1000, 'Removed by teacher');
            navigate('/live-classes');
        } else if (data.type === 'error') {
            toast.error(data.message || 'The class action could not be completed.');
        }
    }, [closePeer, currentUserId, handleSignal, isTeacher, makeOffer, navigate, saveSession]);
    const connect = useCallback(async () => {
        setIsConnecting(true);
        setError('');
        try {
            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error('Camera and microphone access requires a secure browser connection.');
            }
            let stream = localStreamRef.current;
            if (!stream?.getTracks().some((track) => track.readyState === 'live')) {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
                    audio: true
                });
            }
            if (!mountedRef.current) {
                stream.getTracks().forEach((track) => track.stop());
                return;
            }
            localStreamRef.current = stream;
            if (localVideoRef.current) localVideoRef.current.srcObject = stream;

            const token = localStorage.getItem('access_token');
            if (!token) {
                toast.error('Please log in to join this class.');
                navigate('/login');
                return;
            }
            const wsUrl = getWebSocketUrl(`/ws/live-class/${courseId}/`, { token });
            const socket = new WebSocket(wsUrl);
            wsRef.current = socket;
            const timeout = setTimeout(() => {
                if (socket.readyState !== WebSocket.OPEN) {
                    socket.close();
                    setError('Could not connect to the class. Check your connection and try again.');
                    setIsConnecting(false);
                }
            }, 12000);
            socket.onopen = () => {
                clearTimeout(timeout);
                connectionAttemptsRef.current = 0;
                setIsConnected(true);
                setIsConnecting(false);
                setError('');
                toast.success('You joined the live class.');
                
                // ✅ NEW: Force request for existing participants after 1 second
                setTimeout(() => {
                    if (socket.readyState === WebSocket.OPEN) {
                        socket.send(JSON.stringify({ type: 'request_join' }));
                    }
                }, 1000);

                if (isTeacher && !leavingRef.current) {
                    startLiveRequestRef.current = api.post(`/courses/${courseId}/start-live/`).catch((startError) => {
                        console.error('Could not notify students that the live class started:', startError);
                        toast.error(
                            startError.response?.data?.error
                            || 'The class is connected, but students could not be notified.',
                        );
                    });
                }

                if (isTeacher && !leavingRef.current && !sessionRef.current) {
                    const startedAt = new Date();
                    sessionRef.current = {
                        id: `${courseId}-${startedAt.getTime()}-${currentUserId}`,
                        courseId: String(courseId),
                        courseName: className,
                        date: startedAt.toLocaleDateString(),
                        startedAt: startedAt.toISOString(),
                        endedAt: null,
                        attendees: []
                    };
                    saveSession();
                }
                heartbeatRef.current = setInterval(() => {
                    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'ping' }));
                }, 30000);
            };
            socket.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);
                    if (message.type !== 'pong') handleMessage(message);
                } catch (messageError) {
                    console.error('Could not read live class message:', messageError);
                }
            };
            socket.onerror = () => {
                clearTimeout(timeout);
                setError('Live class connection failed. Check your connection and retry.');
                setIsConnecting(false);
            };
            socket.onclose = (event) => {
                clearTimeout(timeout);
                if (heartbeatRef.current) clearInterval(heartbeatRef.current);
                setIsConnected(false);
                setIsConnecting(false);
                if (mountedRef.current && event.code !== 1000 && event.code !== 1001) {
                    peersRef.current.forEach((peer) => peer.close());
                    peersRef.current.clear();
                    pendingCandidatesRef.current.clear();
                    setRemoteStreams({});
                    if (connectionAttemptsRef.current < 5) {
                        const attempt = connectionAttemptsRef.current++;
                        reconnectTimerRef.current = setTimeout(connect, Math.min(1500 * (2 ** attempt), 20000));
                        toast.error('Connection lost. Reconnecting…');
                    } else {
                        setError('Connection failed after several attempts. Please reconnect.');
                    }
                }
            };
        } catch (connectionError) {
            setIsConnecting(false);
            const message = connectionError.name === 'NotAllowedError' || connectionError.name === 'PermissionDeniedError'
                ? 'Allow camera and microphone access in your browser to join.'
                : connectionError.message || 'Could not start your camera and microphone.';
            setError(message);
        }
    }, [className, courseId, currentUserId, handleMessage, isTeacher, navigate, saveSession]);
    const stopRecording = useCallback(() => {
        if (recordingFrameRef.current) cancelAnimationFrame(recordingFrameRef.current);
        recordingFrameRef.current = null;
        const recorder = recorderRef.current;
        if (recorder && recorder.state !== 'inactive') recorder.stop();
    }, []);

    const cleanup = useCallback(() => {
        if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
        if (heartbeatRef.current) clearInterval(heartbeatRef.current);
        if (recorderRef.current?.state !== 'inactive') stopRecording();
        peersRef.current.forEach((peer) => peer.close());
        peersRef.current.clear();
        pendingCandidatesRef.current.clear();
        wsRef.current?.close(1000, 'Class left');
        localStreamRef.current?.getTracks().forEach((track) => track.stop());
        screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    }, [stopRecording]);

    useEffect(() => {
        mountedRef.current = true;
        connect();
        return () => {
            mountedRef.current = false;
            cleanup();
        };
    }, [cleanup, connect]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, [messages, showChat]);

    const toggleTrack = (kind) => {
        const track = kind === 'audio'
            ? localStreamRef.current?.getAudioTracks()[0]
            : localStreamRef.current?.getVideoTracks()[0];
        if (!track) return;
        track.enabled = !track.enabled;
        if (kind === 'audio') setIsMuted(!track.enabled);
        else setIsVideoOff(!track.enabled);
    };

    const toggleScreenShare = async () => {
        if (isScreenSharing) {
            screenStreamRef.current?.getTracks().forEach((track) => track.stop());
            screenStreamRef.current = null;
            const cameraTrack = localStreamRef.current?.getVideoTracks()[0];
            
            peersRef.current.forEach((peer, peerId) => {
                const sender = peer.getSenders().find((item) => item.track?.kind === 'video');
                if (sender && cameraTrack) {
                    sender.replaceTrack(cameraTrack);
                    // Force update for this peer
                    setRemoteStreams((current) => ({
                        ...current,
                        [peerId]: localStreamRef.current
                    }));
                }
            });
            
            if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
            setIsScreenSharing(false);
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
            screenStreamRef.current = stream;
            const screenTrack = stream.getVideoTracks()[0];
            
            peersRef.current.forEach((peer, peerId) => {
                const sender = peer.getSenders().find((item) => item.track?.kind === 'video');
                if (sender) {
                    sender.replaceTrack(screenTrack).then(() => {
                        // ✅ Force the UI to update so students see the screen share
                        setRemoteStreams((current) => ({
                            ...current,
                            [peerId]: stream
                        }));
                    });
                }
            });
            
            if (localVideoRef.current) localVideoRef.current.srcObject = stream;
            setIsScreenSharing(true);
            
            screenTrack.onended = () => {
                screenStreamRef.current = null;
                const cameraTrack = localStreamRef.current?.getVideoTracks()[0];
                peersRef.current.forEach((peer, peerId) => {
                    const sender = peer.getSenders().find((item) => item.track?.kind === 'video');
                    if (sender && cameraTrack) {
                        sender.replaceTrack(cameraTrack);
                        setRemoteStreams((current) => ({
                            ...current,
                            [peerId]: localStreamRef.current
                        }));
                    }
                });
                if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
                setIsScreenSharing(false);
            };
        } catch (shareError) {
            if (shareError.name !== 'NotAllowedError') {
                console.error('Could not share screen:', shareError);
                toast.error('Screen sharing could not be started.');
            }
        }
    };

    const startRecording = async () => {
        if (!isTeacher) return;
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        const context = canvas.getContext('2d');
        const drawFrame = () => {
            if (context) {
                context.fillStyle = '#0f172a';
                context.fillRect(0, 0, canvas.width, canvas.height);
                const videos = [...videoElementsRef.current.entries()]
                    .filter(([, video]) => video.readyState >= 2 && video.videoWidth > 0);
                const columns = Math.max(1, Math.ceil(Math.sqrt(videos.length)));
                const rows = Math.max(1, Math.ceil(videos.length / columns));
                const tileWidth = canvas.width / columns;
                const tileHeight = canvas.height / rows;
                videos.forEach(([id, video], index) => {
                    const x = (index % columns) * tileWidth;
                    const y = Math.floor(index / columns) * tileHeight;
                    const scale = Math.max(tileWidth / video.videoWidth, tileHeight / video.videoHeight);
                    const width = video.videoWidth * scale;
                    const height = video.videoHeight * scale;
                    context.save();
                    context.beginPath();
                    context.rect(x, y, tileWidth, tileHeight);
                    context.clip();
                    context.drawImage(video, x + (tileWidth - width) / 2, y + (tileHeight - height) / 2, width, height);
                    context.fillStyle = 'rgba(2, 6, 23, .72)';
                    context.fillRect(x + 10, y + tileHeight - 38, Math.min(tileWidth - 20, 220), 28);
                    context.fillStyle = '#fff';
                    context.font = '16px sans-serif';
                    const participant = participantsRef.current.find((item) => item.user_id === id);
                    context.fillText(id === currentUserId ? 'Teacher' : participant?.user || 'Student', x + 20, y + tileHeight - 19);
                    context.restore();
                });
            }
            recordingFrameRef.current = requestAnimationFrame(drawFrame);
        };
        drawFrame();
        let recordingAudioTracks = localStreamRef.current?.getAudioTracks() || [];
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            try {
                const audioContext = new AudioContextClass();
                const destination = audioContext.createMediaStreamDestination();
                recordingAudioContextRef.current = audioContext;
                recordingAudioDestinationRef.current = destination;
                recordedAudioTrackIdsRef.current = new Set();
                addRecordingAudioStream(localStreamRef.current);
                Object.values(remoteStreams).forEach(addRecordingAudioStream);
                await audioContext.resume();
                recordingAudioTracks = destination.stream.getAudioTracks();
            } catch (audioError) {
                console.error('Could not mix class audio for recording:', audioError);
                recordingAudioContextRef.current?.close();
                recordingAudioContextRef.current = null;
                recordingAudioDestinationRef.current = null;
            }
        }
        const recordingStream = new MediaStream([
            ...canvas.captureStream(24).getVideoTracks(),
            ...recordingAudioTracks
        ]);
        if (!window.MediaRecorder || !MediaRecorder.isTypeSupported('video/webm')) {
            cancelAnimationFrame(recordingFrameRef.current);
            toast.error('This browser does not support local class recording.');
            recordingAudioContextRef.current?.close();
            recordingAudioContextRef.current = null;
            recordingAudioDestinationRef.current = null;
            recordingStream.getVideoTracks().forEach((track) => track.stop());
            return;
        }
        recordingChunksRef.current = [];
        const recorder = new MediaRecorder(recordingStream, { mimeType: 'video/webm' });
        recorderRef.current = recorder;
        recordingStartedAtRef.current = new Date();
        recorder.ondataavailable = (event) => {
            if (event.data.size) recordingChunksRef.current.push(event.data);
        };
        recorder.onerror = (event) => {
            console.error('Class recording error:', event.error);
            toast.error('The class recording stopped because of an error.');
            setIsRecording(false);
        };
        recorder.onstop = async () => {
            const blob = new Blob(recordingChunksRef.current, { type: 'video/webm' });
            recordingChunksRef.current = [];
            setIsRecording(false);
            if (!blob.size) return;
            try {
                await saveClassRecording({
                    id: `${courseId}-${Date.now()}`,
                    courseId: String(courseId),
                    courseName: className,
                    createdAt: recordingStartedAtRef.current.toISOString(),
                    blob
                });
                toast.success('Recording saved on this device. Find it on the Live Classes page.');
            } catch (saveError) {
                console.error('Could not store class recording:', saveError);
                toast.error('Could not save the recording locally. Check available browser storage.');
            }
            recordingStream.getVideoTracks().forEach((track) => track.stop());
            recordingAudioContextRef.current?.close();
            recordingAudioContextRef.current = null;
            recordingAudioDestinationRef.current = null;
            recordedAudioTrackIdsRef.current.clear();
        };
        recorder.start(1000);
        setIsRecording(true);
        toast.success('Recording the class gallery and audio on this device.');
    };

    const toggleHand = () => {
        const next = !isHandRaised;
        if (sendSocketMessage({ type: next ? 'hand_raise' : 'hand_lower' })) {
            setIsHandRaised(next);
        }
    };

    const sendMessage = (event) => {
        event.preventDefault();
        const text = chatInput.trim();
        if (!text || text.length > 1000 || !isConnected) return;
        if (sendSocketMessage({ type: 'chat', message: text })) setChatInput('');
    };

    const removeParticipant = (participant) => {
        Modal.confirm({
            title: 'Remove participant?',
            content: `Remove ${participant.user} from this live class?`,
            okText: 'Remove',
            okButtonProps: { danger: true },
            cancelText: 'Cancel',
            onOk: () => {
                if (!sendSocketMessage({ type: 'remove_student', target_id: participant.user_id })) {
                    toast.error('Could not remove the student while disconnected.');
                }
            },
        });
    };

    const leaveClass = async () => {
        leavingRef.current = true;
        if (isRecording) stopRecording();
        saveSession({ endedAt: new Date().toISOString() });
        if (isTeacher) {
            try {
                if (startLiveRequestRef.current) await startLiveRequestRef.current;
                await api.post(`/courses/${courseId}/end-live/`);
            } catch (endError) {
                console.error('Could not mark the live class as ended:', endError);
                toast.error(
                    endError.response?.data?.error
                    || 'You left the class, but it could not be marked as ended.',
                );
            }
        }
        cleanup();
        navigate('/live-classes');
    };

    const retryConnection = () => {
        connectionAttemptsRef.current = 0;
        setError('');
        connect();
    };

    if (error && !isConnecting) {
        return (
            <main style={styles.errorPage}>
                <AlertCircle size={46} color="#f87171" />
                <h1>Unable to join class</h1>
                <p>{error}</p>
                <div style={{ display: 'flex', gap: 12 }}>
                    <button style={styles.primaryButton} onClick={retryConnection}>Try again</button>
                    <button style={styles.secondaryButton} onClick={() => navigate('/live-classes')}>Back to live classes</button>
                </div>
            </main>
        );
    }
    const videoTiles = [
        { 
            id: currentUserId, 
            name: isTeacher ? 'You (Teacher)' : 'You (Student)', 
            stream: null, 
            local: true 
        },
        ...participants.map((participant) => ({
            id: participant.user_id,
            name: participant.user,
            stream: remoteStreams[participant.user_id] || null,
            local: false,
            participant
        }))
    ];
    const primaryVideoTile = isTeacher
        ? videoTiles[0]
        : videoTiles.find((tile) => tile.participant?.role === 'TEACHER') || videoTiles[0];
    const sideVideoTiles = videoTiles.filter((tile) => tile.id !== primaryVideoTile?.id);
    const renderVideoTile = (tile, isMainView = false) => (
        <article
            key={tile.id}
            className={isMainView ? 'live-class-tile-main' : 'live-class-tile-small'}
            style={{
                ...styles.videoTile,
                ...(isMainView ? styles.mainVideoTile : styles.sideVideoTile),
            }}
        >
            {tile.local ? (
                <video
                    ref={(element) => {
                        localVideoRef.current = element;
                        if (element) {
                            videoElementsRef.current.set(tile.id, element);
                            if (element.srcObject !== localStreamRef.current) {
                                element.srcObject = localStreamRef.current;
                            }
                        } else {
                            videoElementsRef.current.delete(tile.id);
                        }
                    }}
                    autoPlay
                    muted
                    playsInline
                    style={{
                        ...styles.video,
                        objectFit: isScreenSharing ? 'contain' : 'cover',
                        transform: isScreenSharing ? 'none' : 'scaleX(-1)',
                    }}
                />
            ) : (
                <>
                    <video
                        autoPlay
                        playsInline
                        muted
                        style={{ ...styles.video, objectFit: 'cover' }}
                        ref={(element) => {
                            if (element) {
                                videoElementsRef.current.set(tile.id, element);
                                if (element.srcObject !== tile.stream && tile.stream) {
                                    element.srcObject = tile.stream;
                                }
                            } else {
                                videoElementsRef.current.delete(tile.id);
                            }
                        }}
                    />
                    {tile.stream && (
                        <audio
                            autoPlay
                            playsInline
                            ref={(element) => {
                                if (element) {
                                    remoteAudioElementsRef.current.set(tile.id, element);
                                    if (element.srcObject !== tile.stream) {
                                        element.srcObject = tile.stream;
                                    }
                                    element.play().then(() => {
                                        setAudioPlaybackBlocked(false);
                                    }).catch(() => {
                                        setAudioPlaybackBlocked(true);
                                    });
                                } else {
                                    remoteAudioElementsRef.current.delete(tile.id);
                                }
                            }}
                            style={{ display: 'none' }}
                        />
                    )}
                </>
            )}
            {tile.local && !isScreenSharing && isVideoOff && (
                <div style={styles.cameraOff}><VideoOff size={28} /><span>Camera off</span></div>
            )}
            {!tile.local && !tile.stream && (
                <div style={styles.cameraOff}>
                    <div style={styles.avatar}>{tile.name?.charAt(0)?.toUpperCase() || '?'}</div>
                    <span>Connecting video…</span>
                </div>
            )}
            <div style={{ ...styles.tileFooter, ...(isMainView ? styles.mainTileFooter : styles.sideTileFooter) }}>
                <span>{tile.name}{tile.local ? ' (You)' : ''}</span>
                {isTeacher && !tile.local && tile.participant?.role === 'STUDENT' && (
                    <button
                        title={`Remove ${tile.name}`}
                        onClick={() => removeParticipant(tile.participant)}
                        style={styles.removeButton}
                    >
                        <X size={15} />
                    </button>
                )}
            </div>
        </article>
    );


    return (
        <main className="live-class-page" style={styles.page}>
            <style>{`
                .live-class-header { backdrop-filter: blur(18px); background:rgba(15,23,42,.78); }
                .live-class-content { scrollbar-gutter:stable; }
                .live-chat-heading { display:flex; align-items:center; gap:10px; }
                .live-chat-heading > div { display:flex; flex-direction:column; gap:3px; }
                .live-chat-heading strong { color:#f8fafc; font-size:14px; }
                .live-chat-heading small { color:#94a3b8; font-size:11px; }
                .live-chat-message strong { display:block; font-size:11px; color:#bfdbfe; margin-bottom:4px; }
                .live-chat-message p { margin:0; font-size:13px; line-height:1.45; overflow-wrap:anywhere; }
                .live-chat-message time { display:block; text-align:right; font-size:10px; opacity:.72; margin-top:5px; }
                .live-chat-empty svg { margin-bottom:7px; }
                .live-chat-empty p { margin:0 0 5px; color:#cbd5e1; }
                .live-chat-empty span { font-size:12px; }
                .live-chat-form input { flex:1; min-width:0; padding:10px 12px; color:#f8fafc; background:#1e293b; border:1px solid #334155; border-radius:8px; outline:none; }
                .live-chat-form input:focus { border-color:#60a5fa; }
                .live-chat-form button { width:40px; border:0; border-radius:8px; background:#2563eb; color:white; display:grid; place-items:center; cursor:pointer; }
                .live-chat-form button:disabled { background:#334155; color:#64748b; cursor:not-allowed; }
                .live-class-chat { z-index:15; border:1px solid rgba(148,163,184,.2); border-radius:20px 0 0 20px; background:linear-gradient(165deg,rgba(17,24,39,.98),rgba(8,15,30,.98)); backdrop-filter:blur(20px); }
                .live-class-chat .live-chat-form input { min-height:44px; box-sizing:border-box; }
                .live-class-chat .live-chat-form button { width:44px; min-width:44px; min-height:44px; }
                .live-class-stage-layout { display:grid; grid-template-columns:minmax(0, 1fr) 220px; gap:14px; height:100%; min-height:0; }
                .live-class-main-view { min-width:0; min-height:0; }
                .live-class-side-strip { display:flex; flex-direction:column; gap:10px; min-width:0; min-height:0; overflow-y:auto; }
                .live-class-tile-main { transition:border-color 180ms ease, box-shadow 180ms ease; }
                .live-class-tile-main:hover { border-color:rgba(96,165,250,.55) !important; box-shadow:0 24px 70px rgba(2,6,23,.4); }
                .live-class-controls { flex-shrink:0; z-index:10; }
                .live-class-control-group { scrollbar-width:thin; scrollbar-color:#475569 transparent; }
                @media(max-width:700px) {
                    .live-class-page { height:100vh !important; height:100dvh !important; min-height:0 !important; }
                    .live-class-header { align-items:flex-start !important; padding:calc(10px + env(safe-area-inset-top)) 12px 10px !important; gap:8px !important; }
                    .live-class-header h1 { max-width:52vw; overflow:hidden; font-size:clamp(14px,4vw,18px) !important; text-overflow:ellipsis; white-space:nowrap; }
                    .live-class-connection-state { display:none; }
                    .live-class-content { padding:10px !important; margin-right:0 !important; }
                    .live-class-content-chat { margin-right:0 !important; }
                    .live-class-stage-layout { height:100%; grid-template-columns:minmax(0,1fr); grid-template-rows:minmax(0,1fr) 88px; gap:8px; }
                    .live-class-main-view { min-height:0; }
                    .live-class-tile-main { height:100% !important; min-height:0 !important; max-height:none !important; border-radius:18px !important; }
                    .live-class-side-strip { flex-direction:row; gap:8px; overflow-x:auto; overflow-y:hidden; }
                    .live-class-tile-small { width:124px !important; min-width:124px; height:82px !important; min-height:82px !important; max-height:82px !important; border-radius:12px !important; }
                    .live-class-controls { flex-direction:row !important; align-items:center !important; padding:8px 10px calc(8px + env(safe-area-inset-bottom)) !important; gap:8px !important; }
                    .live-class-control-group { flex:1; min-width:0; flex-wrap:nowrap !important; justify-content:flex-start !important; overflow-x:auto; overflow-y:hidden; gap:6px !important; }
                    .live-class-control-group > button { flex-shrink:0; min-height:44px; white-space:nowrap; }
                    .live-class-controls > button { flex-shrink:0; min-height:44px; justify-content:center; padding:9px 11px !important; }
                    .live-class-chat { position:fixed !important; top:auto !important; right:8px !important; bottom:calc(78px + env(safe-area-inset-bottom)) !important; left:8px !important; width:auto !important; height:min(64dvh,560px) !important; max-height:calc(100dvh - 130px) !important; border:1px solid rgba(148,163,184,.28) !important; border-radius:18px !important; box-shadow:0 24px 70px rgba(0,0,0,.55) !important; }
                    .live-class-chat .live-chat-heading strong { font-size:15px; }
                    .live-class-chat .live-chat-form { padding:10px; padding-bottom:calc(10px + env(safe-area-inset-bottom)); }
                    .live-class-chat .live-chat-message { max-width:92%; }
                    .live-class-chat .live-chat-form input { font-size:16px; }
                }
                @media(max-width:420px) {
                    .live-class-header { padding-left:9px !important; padding-right:9px !important; }
                    .live-class-header-status { gap:5px !important; }
                    .live-class-count-badge { margin-left:2px !important; padding:6px 8px !important; }
                    .live-class-content { padding:8px !important; }
                    .live-class-controls { padding-left:7px !important; padding-right:7px !important; }
                    .live-class-control-group > button { padding:9px !important; }
                    .live-class-control-group > button span { font-size:11px; }
                }
            `}</style>
            <header className="live-class-header" style={styles.header}>
                <div>
                    <div style={styles.liveLabel}><span style={styles.liveDot} /> LIVE CLASS</div>
                    <h1 style={styles.title}>{className}</h1>
                </div>
                <div className="live-class-header-status" style={styles.headerStatus}>
                    {isConnected ? <Wifi size={16} color="#4ade80" /> : <WifiOff size={16} color="#f87171" />}
                    <span className="live-class-connection-state">
                        {isConnecting ? 'Connecting…' : isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                    <span className="live-class-count-badge" style={styles.countBadge}><Users size={15} /> {participants.length + 1}</span>
                </div>
            </header>

            <section className={`live-class-content ${showChat ? 'live-class-content-chat' : ''}`} style={{ ...styles.content, marginRight: showChat ? 360 : 0 }}>
                {isConnecting && <div style={styles.connecting}>Connecting to your class…</div>}
                <div className="live-class-stage-layout">
                    <div className="live-class-main-view">
                        {primaryVideoTile && renderVideoTile(primaryVideoTile, true)}
                    </div>
                    <aside className="live-class-side-strip" aria-label="Other class participants">
                        {sideVideoTiles.map((tile) => renderVideoTile(tile))}
                    </aside>
                </div>
                {isTeacher && raisedHands.length > 0 && (
                    <div style={styles.handNotice}><Hand size={17} /> {raisedHands.map((person) => person.user).join(', ')} {raisedHands.length === 1 ? 'has' : 'have'} a hand raised</div>
                )}
            </section>

            <footer className="live-class-controls" style={styles.controls}>
                <div className="live-class-control-group" style={styles.controlGroup}>
                    {audioPlaybackBlocked && (
                        <button style={styles.controlButton} onClick={enableRemoteAudio} title="Enable class audio" aria-label="Enable class audio">
                            Enable class audio
                        </button>
                    )}
                    <button style={{ ...styles.controlButton, ...(isMuted ? styles.controlActive : {}) }} onClick={() => toggleTrack('audio')} title={isMuted ? 'Turn microphone on' : 'Mute microphone'} aria-label={isMuted ? 'Turn microphone on' : 'Mute microphone'}>
                        {isMuted ? <MicOff /> : <Mic />}<span>{isMuted ? 'Unmute' : 'Mute'}</span>
                    </button>
                    <button style={{ ...styles.controlButton, ...(isVideoOff ? styles.controlActive : {}) }} onClick={() => toggleTrack('video')} title={isVideoOff ? 'Turn camera on' : 'Turn camera off'} aria-label={isVideoOff ? 'Turn camera on' : 'Turn camera off'}>
                        {isVideoOff ? <VideoOff /> : <Video />}<span>{isVideoOff ? 'Start video' : 'Stop video'}</span>
                    </button>
                    {isTeacher && <>
                        <button style={{ ...styles.controlButton, ...(isScreenSharing ? styles.controlActive : {}) }} onClick={toggleScreenShare} title={isScreenSharing ? 'Stop sharing' : 'Share screen'} aria-label={isScreenSharing ? 'Stop screen sharing' : 'Share screen'}>
                            <Monitor /><span>{isScreenSharing ? 'Stop sharing' : 'Share screen'}</span>
                        </button>
                        <button style={{ ...styles.controlButton, ...(isRecording ? styles.recordingButton : {}) }} onClick={isRecording ? stopRecording : startRecording} title={isRecording ? 'Stop recording' : 'Record class'} aria-label={isRecording ? 'Stop recording' : 'Record class'}>
                            {isRecording ? <Square /> : <Play />}<span>{isRecording ? 'Stop recording' : 'Record class'}</span>
                        </button>
                    </>}
                    {!isTeacher && <button style={{ ...styles.controlButton, ...(isHandRaised ? styles.handActive : {}) }} onClick={toggleHand} title={isHandRaised ? 'Lower hand' : 'Raise hand'} aria-label={isHandRaised ? 'Lower hand' : 'Raise hand'}>
                        {isHandRaised ? <HandMetal /> : <Hand />}<span>{isHandRaised ? 'Lower hand' : 'Raise hand'}</span>
                    </button>}
                    <button style={styles.endButton} onClick={leaveClass} title="Leave live class" aria-label="Leave live class"><PhoneOff /><span>Leave class</span></button>
                </div>
                <button style={styles.chatToggle} onClick={() => setShowChat((value) => !value)} aria-label={showChat ? 'Close class chat' : 'Open class chat'} aria-expanded={showChat}>
                    <MessageSquare /> Chat {messages.length > 0 && <span style={styles.unreadBadge}>{messages.length}</span>}
                </button>
            </footer>

            {showChat && <aside className="live-class-chat" style={styles.chatPanel}>
                <div style={styles.chatHeader}>
                    <div className="live-chat-heading"><MessageSquare size={18} /><div><strong>Class chat</strong><small>{participants.length + 1} participants</small></div></div>
                    <button type="button" onClick={() => setShowChat(false)} style={styles.closeChat} aria-label="Close class chat"><X size={18} /></button>
                </div>
                <div style={styles.messageList}>
                    {messages.length === 0
                        ? <div className="live-chat-empty" style={styles.emptyChat}><MessageSquare size={30} /><p>Class chat is ready</p><span>Send a message to everyone in class.</span></div>
                        : messages.map((message) => {
                            const ownMessage = message.senderId === currentUserId;
                            return <div key={message.id} style={{ ...styles.messageRow, justifyContent: ownMessage ? 'flex-end' : 'flex-start' }}>
                                <div className="live-chat-message" style={{ ...styles.messageBubble, ...(ownMessage ? styles.ownMessage : {}) }}>
                                    {!ownMessage && <strong>{message.sender || 'Participant'}</strong>}
                                    <p>{message.text}</p>
                                    <time>{formatTime(message.time)}</time>
                                </div>
                            </div>;
                        })}
                    <div ref={messagesEndRef} />
                </div>
                <form onSubmit={sendMessage} className="live-chat-form" style={styles.chatForm}>
                    <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} maxLength={1000} placeholder="Message everyone…" aria-label="Message everyone in class" disabled={!isConnected} />
                    <button type="submit" disabled={!isConnected || !chatInput.trim()} aria-label="Send message"><Send size={17} /></button>
                </form>
            </aside>}
        </main>
    );
};

const styles = {
    page: { height: '100dvh', minHeight: 0, display: 'flex', flexDirection: 'column', background: 'radial-gradient(ellipse at 18% 0%, #172554 0%, #0b1120 42%, #060a14 100%)', color: '#f8fafc', overflow: 'hidden', fontFamily: 'Inter, system-ui, sans-serif', position: 'relative' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'calc(12px + env(safe-area-inset-top)) 24px 12px', borderBottom: '1px solid rgba(148,163,184,.16)', background: 'linear-gradient(110deg, rgba(15,23,42,.94), rgba(30,41,59,.72))', gap: 16, flexShrink: 0 },
    liveLabel: { display: 'flex', alignItems: 'center', gap: 7, color: '#fda4af', fontSize: 11, letterSpacing: 1.4, fontWeight: 800 },
    liveDot: { width: 8, height: 8, background: '#f43f5e', borderRadius: '50%', boxShadow: '0 0 12px #f43f5e' },
    title: { fontSize: 'clamp(16px, 2vw, 22px)', margin: '5px 0 0', fontWeight: 700, letterSpacing: '-.02em' },
    headerStatus: { display: 'flex', alignItems: 'center', gap: 8, color: '#cbd5e1', fontSize: 13 },
    countBadge: { display: 'flex', alignItems: 'center', gap: 6, background: '#1e293b', borderRadius: 18, padding: '7px 10px', marginLeft: 8 },
    content: { flex: 1, minHeight: 0, overflowY: 'auto', padding: 18, transition: 'margin 180ms ease' },
    connecting: { textAlign: 'center', color: '#94a3b8', padding: '8px 0 15px', fontSize: 13 },
    videoTile: { position: 'relative', minHeight: 120, borderRadius: 18, overflow: 'hidden', background: 'linear-gradient(145deg, #172033, #0b1220)', border: '1px solid rgba(148,163,184,.18)', boxShadow: '0 18px 50px rgba(2,6,23,.32)', flexShrink: 0 },
    mainVideoTile: { height: '100%', minHeight: 280, maxHeight: 'calc(100dvh - 210px)' },
    sideVideoTile: { aspectRatio: '4 / 3', maxHeight: 180, minHeight: 112 },
    video: { width: '100%', height: '100%', objectFit: 'cover', background: '#080d18' },
    tileFooter: { position: 'absolute', bottom: 10, left: 10, right: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'white', background: 'rgba(2, 6, 23, .72)', padding: '7px 10px', borderRadius: 7, fontSize: 13 },
    mainTileFooter: { fontSize: 14 },
    sideTileFooter: { bottom: 6, left: 6, right: 6, padding: '5px 7px', fontSize: 11 },
    cameraOff: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#94a3b8', background: '#111827' },
    avatar: { width: 58, height: 58, display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#253550', fontSize: 22, color: '#dbeafe' },
    removeButton: { background: '#7f1d1d', border: 0, color: 'white', borderRadius: 6, width: 27, height: 27, display: 'grid', placeItems: 'center', cursor: 'pointer' },
    handNotice: { position: 'fixed', bottom: 100, left: 20, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#422006', color: '#fde68a', borderRadius: 9, fontSize: 13 },
    controls: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 18px calc(10px + env(safe-area-inset-bottom))', background: 'rgba(15,23,42,.94)', borderTop: '1px solid rgba(148,163,184,.18)', boxShadow: '0 -12px 35px rgba(2,6,23,.24)', gap: 12, backdropFilter: 'blur(18px)' },
    controlGroup: { display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' },
    controlButton: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 13px', borderRadius: 12, background: 'linear-gradient(145deg, #29364d, #1d293b)', color: 'white', border: '1px solid rgba(148,163,184,.14)', cursor: 'pointer', fontSize: 12, fontWeight: 650, boxShadow: '0 5px 14px rgba(2,6,23,.18)' },
    controlActive: { background: '#7f1d1d' },
    recordingButton: { background: '#b91c1c' },
    handActive: { background: '#92400e' },
    endButton: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 12, background: 'linear-gradient(135deg, #ef4444, #b91c1c)', color: 'white', border: '1px solid rgba(254,202,202,.22)', cursor: 'pointer', fontSize: 12, fontWeight: 700, boxShadow: '0 7px 18px rgba(220,38,38,.22)' },
    chatToggle: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 12, background: 'linear-gradient(135deg, #2563eb, #4f46e5)', color: 'white', border: '1px solid rgba(191,219,254,.2)', cursor: 'pointer', fontSize: 13, fontWeight: 700, position: 'relative', boxShadow: '0 7px 18px rgba(37,99,235,.22)' },
    unreadBadge: { background: '#ef4444', borderRadius: 12, padding: '2px 6px', fontSize: 10 },
    chatPanel: { position: 'absolute', top: 0, right: 0, bottom: 0, width: 360, display: 'flex', flexDirection: 'column', background: 'linear-gradient(165deg, rgba(17,24,39,.98), rgba(8,15,30,.98))', borderLeft: '1px solid rgba(148,163,184,.2)', boxShadow: '-16px 0 48px rgba(0,0,0,.32)' },
    chatHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottom: '1px solid rgba(148,163,184,.14)', flexShrink: 0 },
    closeChat: { background: 'transparent', border: 0, color: '#94a3b8', cursor: 'pointer' },
    messageList: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, padding: 14 },
    emptyChat: { margin: 'auto', textAlign: 'center', color: '#64748b', fontSize: 13 },
    messageRow: { display: 'flex' },
    messageBubble: { maxWidth: '84%', background: 'linear-gradient(145deg, #1e293b, #172033)', padding: '10px 12px', borderRadius: 14, color: '#e2e8f0', border: '1px solid rgba(148,163,184,.1)', boxShadow: '0 5px 16px rgba(2,6,23,.16)' },
    ownMessage: { background: 'linear-gradient(135deg, #2563eb, #4f46e5)', color: 'white', borderColor: 'rgba(191,219,254,.14)' },
    chatForm: { display: 'flex', gap: 8, padding: 12, borderTop: '1px solid rgba(148,163,184,.14)', flexShrink: 0 },
    errorPage: { minHeight: '100vh', background: '#0b1120', color: 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, textAlign: 'center' },
    primaryButton: { padding: '10px 16px', background: '#2563eb', color: 'white', border: 0, borderRadius: 8, cursor: 'pointer' },
    secondaryButton: { padding: '10px 16px', background: 'transparent', color: 'white', border: '1px solid #475569', borderRadius: 8, cursor: 'pointer' }
};

export default LiveClass;
