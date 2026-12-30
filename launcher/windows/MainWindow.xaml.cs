using Microsoft.Win32;
using System.Diagnostics;
using System.IO;
using System.Windows;

namespace UchiGame.Windows;

public partial class MainWindow : Window
{
    public MainWindow() => InitializeComponent();

    private void Browse_Click(object sender, RoutedEventArgs e)
    {
        var dialog = new OpenFileDialog
        {
            Title = "Выбери исполняемый файл игры",
            Filter = "Программы Windows (*.exe)|*.exe"
        };
        if (dialog.ShowDialog() == true)
            GamePath.Text = dialog.FileName;
    }

    private void Play_Click(object sender, RoutedEventArgs e)
    {
        var path = GamePath.Text.Trim();
        if (!File.Exists(path))
        {
            StatusText.Text = "Не найден EXE-файл. Сначала выбери игру.";
            return;
        }

        try
        {
            Process.Start(new ProcessStartInfo
            {
                FileName = path,
                WorkingDirectory = Path.GetDirectoryName(path)!,
                UseShellExecute = true
            });
            Close();
        }
        catch (Exception ex)
        {
            StatusText.Text = "Не удалось запустить игру: " + ex.Message;
        }
    }
}
