import React, { useState, useEffect, useRef } from 'react';
import { loadModules } from 'esri-loader';
import '../styles/popup.css';

const CustomPopup: React.FC = () => {
    const [popupData, setPopupData] = useState<any>(null);
    const [mapView, setMapView] = useState<any>(null);
    const clickHandleRef = useRef<any>(null);

    useEffect(() => {
        initializeMap();
        return () => {
            if (clickHandleRef.current) {
                clickHandleRef.current.remove();
            }
        };
    }, []);

    const initializeMap = async () => {
        try {
            const [Map, MapView] = await loadModules([
                'esri/Map',
                'esri/views/MapView'
            ]);

            // Listen for map initialization from Experience Builder
            window.addEventListener('message', (event) => {
                if (event.data.type === 'EXB_MAP_READY' && event.data.mapView) {
                    setupMapInteractions(event.data.mapView);
                }
            });

            // For standalone testing
            const map = new Map({
                basemap: 'streets-vector'
            });

            const view = new MapView({
                container: 'mapView',
                map: map,
                center: [-113.4909, 53.5444],
                zoom: 10
            });

            await view.when();
            setMapView(view);
            setupMapInteractions(view);

        } catch (error) {
            console.error('Error initializing map:', error);
        }
    };

    const setupMapInteractions = (view: any) => {
        if (clickHandleRef.current) {
            clickHandleRef.current.remove();
        }

        clickHandleRef.current = view.on('click', async (event: any) => {
            try {
                const response = await view.hitTest(event);
                const featureResult = response.results.find(
                    (r: any) => r.graphic && r.graphic.layer?.type === 'feature'
                );

                if (!featureResult) {
                    setPopupData(null);
                    return;
                }

                const layer = featureResult.graphic.layer;
                const graphic = featureResult.graphic;

                // Get full attributes
                let fullAttributes = graphic.attributes;
                try {
                    const oidField = layer.objectIdField || 'FID';
                    const oid = graphic.attributes[oidField];

                    const queryResponse = await layer.queryFeatures({
                        objectIds: [oid],
                        outFields: ['*'],
                        returnGeometry: false
                    });

                    if (queryResponse.features.length > 0) {
                        fullAttributes = queryResponse.features[0].attributes;
                    }
                } catch (queryErr) {
                    console.error('Query failed:', queryErr);
                }

                // Highlight feature
                const [Graphic] = await loadModules(['esri/Graphic']);
                const highlightGraphic = new Graphic({
                    geometry: graphic.geometry,
                    symbol: {
                        type: 'simple-marker',
                        color: [255, 0, 0, 0.6],
                        outline: { color: [255, 255, 255], width: 2 }
                    }
                });

                view.graphics.removeAll();
                view.graphics.add(highlightGraphic);

                setPopupData({
                    attributes: fullAttributes,
                    layerTitle: layer.title,
                    geometry: graphic.geometry
                });

            } catch (err) {
                console.error('Error during hitTest:', err);
            }
        });
    };

    // Your existing helper functions
    const getStatus = (hours: string) => {
        if (!hours) return { isOpen: false, text: 'Unknown' };
        const isClosed = hours.toLowerCase().includes('closed');
        return {
            isOpen: !isClosed,
            text: isClosed ? 'Closed' : 'Open'
        };
    };

    const formatServices = (services: string) => {
        if (!services || services.trim() === '') {
            return ['No services listed'];
        }
        const items = services.split(/[,;]/).map(item => item.trim()).filter(item => item !== '');
        return items.length > 0 ? items : ['No services listed'];
    };

    return (
        <div className="custom-popup-widget">
            {/* Map Container for standalone use */}
            <div id="mapView" style={{ height: '300px', marginBottom: '10px' }}></div>

            {/* Your existing popup UI */}
            {popupData && (
                <div className="popup-content">
                    <h5>{popupData.attributes.Organization_name || 'Unnamed Feature'}</h5>

                    <p className="address">
                        {popupData.attributes.Physical_Address || popupData.attributes.Street_Address || 'Address not available'}
                    </p>

                    <p className={`status ${getStatus(popupData.attributes.Operating_Hours).isOpen ? 'open' : 'closed'}`}>
                        {getStatus(popupData.attributes.Operating_Hours).text}
                    </p>

                    {popupData.attributes.Operating_Hours && (
                        <div className="hours">
                            <strong>Hours:</strong> {popupData.attributes.Operating_Hours}
                        </div>
                    )}

                    {/* Rest of your existing popup content */}
                    <div className="services-section">
                        <div className="section-title">Services Offered</div>
                        <ul>
                            {formatServices(popupData.attributes.ServicesOffered).map((service, index) => (
                                <li key={index}>{service}</li>
                            ))}
                        </ul>
                    </div>

                    {/* Additional info sections */}
                    {popupData.attributes.Website && (
                        <a href={popupData.attributes.Website} target="_blank" rel="noopener noreferrer" className="website-btn">
                            View Website
                        </a>
                    )}
                </div>
            )}
        </div>
    );
};

export default CustomPopup;