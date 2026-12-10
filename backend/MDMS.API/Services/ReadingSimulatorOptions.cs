namespace MDMS.API.Services;

public class ReadingSimulatorOptions
{
    public bool Enabled { get; set; }

    public int IntervalSeconds { get; set; } = 15;

    public double SpikeProbability { get; set; } = 0.03;

    public double GapProbability { get; set; } = 0.05;

    public int SimulatedMinutesPerReading { get; set; } = 15;
}