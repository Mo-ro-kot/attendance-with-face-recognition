export default function MatchResults({ results, isLoading }) {
    if (!results) {
        return (
            <div className="bg-white rounded-lg p-8 shadow-md text-center text-gray-600">
                <p className="text-lg">No results yet. Capture an image to start recognition.</p>
            </div>
        );
    }

    const { faces_detected, matches } = results;

    return (
        <div className="bg-white rounded-lg p-8 shadow-md">
            <div className="flex gap-4 mb-6">
                <span className="badge badge-blue">Faces Detected: {faces_detected}</span>
                <span className="badge badge-green">Matches Found: {matches.length}</span>
            </div>

            {isLoading && <div className="spinner text-center py-4">Processing...</div>}

            {matches.length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                    <p className="text-lg">No matching faces found in database.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    <h3 className="text-xl font-bold text-primary mb-4">Recognition Results</h3>
                    {matches.map((match) => (
                        <div key={match.user_id} className="match-card border border-gray-300 rounded-lg p-4 hover:shadow-md transition">
                            <div className="match-header flex justify-between items-center mb-3">
                                <h4 className="text-lg font-semibold text-primary">{match.user_name}</h4>
                                <span className="confidence-badge bg-secondary text-white px-3 py-1 rounded-full font-bold">
                                    {(match.confidence * 100).toFixed(1)}%
                                </span>
                            </div>
                            <div className="match-details">
                                <p className="text-gray-600 mb-2">User ID: {match.user_id}</p>
                                <div className="confidence-bar bg-gray-200 h-2 rounded-full overflow-hidden">
                                    <div
                                        className="confidence-fill h-full bg-gradient-to-r from-warning to-success transition-all"
                                        style={{ width: `${match.confidence * 100}%` }}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
