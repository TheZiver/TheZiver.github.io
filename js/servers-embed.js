(function() {
    var frame = document.getElementById('servers-frame');
    if (!frame) return;

    var ORIGIN = 'https://servers.theziver.com';
    var MIN_HEIGHT = 400;
    var MAX_HEIGHT = 20000;

    function applyHeight(value) {
        if (typeof value !== 'number' || !isFinite(value)) return;
        var height = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.round(value)));
        frame.style.height = height + 'px';
    }

    window.addEventListener('message', function(event) {
        if (event.origin !== ORIGIN || event.source !== frame.contentWindow) return;
        var data = event.data;
        if (!data || data.type !== 'fish-servers-height') return;
        applyHeight(data.height);
    });

    function requestHeight() {
        try {
            frame.contentWindow.postMessage({ type: 'fish-servers-height-request' }, ORIGIN);
        } catch (error) {
            // Keep the default iframe height if the frame is not reachable.
        }
    }

    frame.addEventListener('load', requestHeight);
    requestHeight();
})();
