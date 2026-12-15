import React, { useState, useEffect } from 'react';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import api from '../../services/api';
import {
    View,
    StyleSheet,
    ActivityIndicator,
    Text,
    SafeAreaView,
    StatusBar,
    TouchableOpacity,
    Platform
} from 'react-native';
import { WebView } from 'react-native-webview';
import { MaterialIcons } from '@expo/vector-icons';

import { Enterprise, RootStackParamList } from '../../navigation/types';
import { useAppTheme } from '../../context/ThemeContext';

// Scène 3D construite avec three.js à partir des mêmes positions que le plan 2D
const buildScene = (stands: Enterprise[]) => `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<style>body{margin:0;overflow:hidden;touch-action:none;background:#eef2f0}</style></head><body>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
const stands=${JSON.stringify(stands.map(s => ({ id: s.id, n: s.name, x: Number(s.map_pos_x), y: Number(s.map_pos_y) }))).replace(/</g, '\\u003c')};
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(45,innerWidth/innerHeight,1,1000);
const r=new THREE.WebGLRenderer({antialias:true,alpha:true});
r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth,innerHeight); document.body.appendChild(r.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x667766,1));
const floor=new THREE.Mesh(new THREE.BoxGeometry(104,1,89),new THREE.MeshLambertMaterial({color:0xd5ddd8}));
floor.position.y=-.5; scene.add(floor);
const boxes=stands.map(s=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(5,3,3.5),new THREE.MeshLambertMaterial({color:0x006b31}));
  m.position.set(s.x-50,1.5,(s.y-50)*.85); m.userData=s; scene.add(m);
  const c=document.createElement('canvas'); c.width=256; c.height=64; const g=c.getContext('2d');
  g.fillStyle='#fff'; g.fillRect(0,0,256,64); g.fillStyle='#111'; g.font='bold 24px sans-serif'; g.textAlign='center'; g.fillText(s.n,128,40,246);
  const l=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c)}));
  l.scale.set(8,2,1); l.position.set(m.position.x,5,m.position.z); scene.add(l); return m;});
let a=0,d=150,last=null,moved=0,pinch=0;
const draw=()=>{cam.position.set(Math.sin(a)*d*.7,d*.7,Math.cos(a)*d*.7); cam.lookAt(0,0,0); r.render(scene,cam);};
const gap=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
addEventListener('touchstart',e=>{last=e.touches[0].clientX; moved=e.touches.length>1?99:0; pinch=e.touches.length>1?gap(e.touches):0;});
addEventListener('touchmove',e=>{
  if(e.touches.length>1){const g=gap(e.touches); if(pinch) d=Math.min(250,Math.max(50,d*pinch/g)); pinch=g; moved=99;}
  else{const x=e.touches[0].clientX; a-=(x-last)*.01; moved+=Math.abs(x-last); last=x;} draw();});
addEventListener('touchend',e=>{
  if(moved>8||e.touches.length) return; const t=e.changedTouches[0], ray=new THREE.Raycaster();
  ray.setFromCamera({x:t.clientX/innerWidth*2-1,y:-t.clientY/innerHeight*2+1},cam);
  const hit=ray.intersectObjects(boxes)[0]; if(hit) send(hit.object.userData.id);});
function send(id){const m=String(id); if(window.ReactNativeWebView) window.ReactNativeWebView.postMessage(m); else parent.postMessage({stand:m},'*');}
if(!window.ReactNativeWebView){ // navigateur : souris (glisser, molette, clic)
  let down=false, px=0, dist=0;
  addEventListener('mousedown',e=>{down=true; px=e.clientX; dist=0;});
  addEventListener('mousemove',e=>{if(!down) return; a-=(e.clientX-px)*.01; dist+=Math.abs(e.clientX-px); px=e.clientX; draw();});
  addEventListener('mouseup',e=>{down=false; if(dist>5) return; const ray=new THREE.Raycaster();
    ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:-e.clientY/innerHeight*2+1},cam);
    const hit=ray.intersectObjects(boxes)[0]; if(hit) send(hit.object.userData.id);});
  addEventListener('wheel',e=>{d=Math.min(250,Math.max(50,d+e.deltaY*.1)); draw();});
}
addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight; cam.updateProjectionMatrix(); r.setSize(innerWidth,innerHeight); draw();});
draw();
</script></body></html>`;

export default function Map3DScreen() {
    const navigation = useNavigation<NavigationProp<RootStackParamList>>();
    const [stands, setStands] = useState<Enterprise[]>([]);
    const { colors, isDark } = useAppTheme();
    const [loading, setLoading] = useState<boolean>(true);
    const [hasError, setHasError] = useState<boolean>(false);
    const [key, setKey] = useState<number>(0);

    const loadStands = () => {
        api.get<Enterprise[]>('/api/enterprises/')
            .then(res => setStands(res.data.filter(e => e.map_pos_x != null && e.map_pos_y != null)))
            .catch(() => { setLoading(false); setHasError(true); });
    };

    useEffect(loadStands, []);

    const openStand = (id: string) => {
        const enterprise = stands.find(e => String(e.id) === id);
        if (enterprise) navigation.navigate('EnterpriseDetail', { enterprise });
    };

    useEffect(() => {
        if (Platform.OS !== 'web') return;
        const listener = (event: any) => { if (event.data?.stand) openStand(event.data.stand); };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, [stands]);

    const handleRetry = () => {
        loadStands();
        setHasError(false);
        setLoading(true);
        setKey(prev => prev + 1);
    };

    return (
        <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.surface }]}>
            <StatusBar
                barStyle={isDark ? "light-content" : "dark-content"}
                backgroundColor={colors.surface}
            />

            {/* Header Fixe */}
            <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.surfaceContainerHighest }]}>
                <View style={styles.headerTitleCol}>
                    <Text style={[styles.headerCategory, { color: colors.secondary }]}>
                        Forum Entreprises EMSI
                    </Text>
                    <Text style={[styles.headerTitle, { color: colors.onSurface }]}>
                        Immersion 3D Interactive
                    </Text>
                </View>
            </View>

            <View style={[styles.container, { backgroundColor: colors.surface }]}>
                {loading && !hasError && (
                    <View style={[styles.loaderContainer, { backgroundColor: colors.surface }]}>
                        <ActivityIndicator size="large" color={colors.primary} />
                        <Text style={[styles.loadingText, { color: colors.onSurfaceVariant }]}>
                            Chargement de la scène 3D...
                        </Text>
                    </View>
                )}

                {hasError ? (
                    <View style={styles.errorContainer}>
                        <View style={[styles.errorIconBox, { backgroundColor: colors.errorContainer }]}>
                            <MaterialIcons name="cloud-off" size={32} color={colors.error} />
                        </View>
                        <Text style={[styles.errorTitle, { color: colors.onSurface }]}>
                            Impossible de charger la vue 3D
                        </Text>
                        <Text style={[styles.errorSubtitle, { color: colors.onSurfaceVariant }]}>
                            Vérifiez votre connexion internet ou la connexion au serveur.
                        </Text>
                        <TouchableOpacity
                            style={[styles.retryButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
                            onPress={handleRetry}
                            activeOpacity={0.8}
                        >
                            <MaterialIcons name="refresh" size={18} color={colors.onPrimary} />
                            <Text style={[styles.retryButtonText, { color: colors.onPrimary }]}>
                                Réessayer
                            </Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    Platform.OS === 'web' ? (
                        // react-native-webview n'existe pas sur le web : on utilise une iframe
                        React.createElement('iframe', {
                            key,
                            srcDoc: buildScene(stands),
                            onLoad: () => setLoading(false),
                            style: { flex: 1, width: '100%', height: '100%', border: 'none' },
                        })
                    ) : (
                    <WebView
                        key={key}
                        originWhitelist={['*']}
                        source={{ html: buildScene(stands) }}
                        onMessage={({ nativeEvent }) => openStand(nativeEvent.data)}
                        style={styles.webview}
                        onLoadEnd={() => setLoading(false)}
                        onError={() => {
                            setLoading(false);
                            setHasError(true);
                        }}
                        javaScriptEnabled={true}
                        domStorageEnabled={true}
                        allowsInlineMediaPlayback={true}
                    />
                    )
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    container: {
        flex: 1,
        position: 'relative',
    },

    /* Header Fixe */
    header: {
        height: 64,
        paddingHorizontal: 16,
        justifyContent: 'center',
        borderBottomWidth: 1,
    },
    headerTitleCol: {
        justifyContent: 'center',
    },
    headerCategory: {
        fontFamily: 'Inter-Bold',
        fontSize: 10,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    headerTitle: {
        fontFamily: 'Syne-Bold',
        fontSize: 17,
    },

    /* WebView & Loading */
    webview: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    loaderContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
        gap: 12,
    },
    loadingText: {
        fontFamily: 'Inter-Medium',
        fontSize: 14,
    },

    /* Error State */
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
        gap: 12,
    },
    errorIconBox: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
    },
    errorTitle: {
        fontFamily: 'Syne-Bold',
        fontSize: 18,
        textAlign: 'center',
    },
    errorSubtitle: {
        fontFamily: 'Inter-Regular',
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 20,
        maxWidth: 280,
    },
    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 18,
        paddingVertical: 12,
        borderRadius: 12,
        gap: 8,
        marginTop: 8,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    retryButtonText: {
        fontFamily: 'Poppins-SemiBold',
        fontSize: 14,
    },
});