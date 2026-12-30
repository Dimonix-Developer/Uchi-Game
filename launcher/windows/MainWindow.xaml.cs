using Microsoft.Win32;
using System.Collections.ObjectModel;
using System.Diagnostics;
using System.IO;
using System.Text.Json;
using System.Windows;
using System.Windows.Controls;

namespace UchiGame.Windows;

public sealed class GameEntry
{
    public string Name { get; set; } = "";
    public string Path { get; set; } = "";
}

public partial class MainWindow : Window
{
    private readonly ObservableCollection<GameEntry> _games = new();
    private readonly string _libraryFile = System.IO.Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "UchiGame", "library.json");

    public MainWindow()
    {
        InitializeComponent();
        GamesList.ItemsSource = _games;
        LoadLibrary();
    }

    private void LoadLibrary()
    {
        try
        {
            if (!File.Exists(_libraryFile)) return;
            var entries = JsonSerializer.Deserialize<List<GameEntry>>(File.ReadAllText(_libraryFile)) ?? new();
            foreach (var entry in entries.Where(x => File.Exists(x.Path))) _games.Add(entry);
            StatusText.Text = $"В библиотеке игр: {_games.Count}";
        }
        catch
        {
            StatusText.Text = "Не удалось прочитать библиотеку. Можно добавить игры заново.";
        }
    }

    private void SaveLibrary()
    {
        try
        {
            Directory.CreateDirectory(System.IO.Path.GetDirectoryName(_libraryFile)!);
            File.WriteAllText(_libraryFile, JsonSerializer.Serialize(_games));
        }
        catch (Exception ex)
        {
            StatusText.Text = "Не удалось сохранить библиотеку: " + ex.Message;
        }
    }

    private void Browse_Click(object sender, RoutedEventArgs e)
    {
        var dialog = new OpenFileDialog
        {
            Title = "Добавить игру в Uchi Game",
            Filter = "Программы Windows (*.exe)|*.exe"
        };
        if (dialog.ShowDialog() != true) return;
        var fullPath = System.IO.Path.GetFullPath(dialog.FileName);
        if (_games.Any(x => string.Equals(x.Path, fullPath, StringComparison.OrdinalIgnoreCase)))
        {
            StatusText.Text = "Эта игра уже добавлена.";
            return;
        }
        _games.Add(new GameEntry { Name = System.IO.Path.GetFileNameWithoutExtension(fullPath), Path = fullPath });
        GamesList.SelectedIndex = _games.Count - 1;
        SaveLibrary();
        StatusText.Text = "Игра добавлена в библиотеку.";
    }

    private void GamesList_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (GamesList.SelectedItem is GameEntry game)
            StatusText.Text = "Выбрана игра: " + game.Name;
    }

    private void Play_Click(object sender, RoutedEventArgs e)
    {
        if (GamesList.SelectedItem is not GameEntry game || !File.Exists(game.Path))
        {
            StatusText.Text = "Сначала добавь и выбери игру.";
            return;
        }
        try
        {
            Process.Start(new ProcessStartInfo
            {
                FileName = game.Path,
                WorkingDirectory = System.IO.Path.GetDirectoryName(game.Path)!,
                UseShellExecute = true
            });
            Close();
        }
        catch (Exception ex)
        {
            StatusText.Text = "Не удалось запустить игру: " + ex.Message;
        }
    }

    private void UchiId_Click(object sender, RoutedEventArgs e)
    {
        MessageBox.Show("Uchi ID будет единым аккаунтом для библиотеки и облачных сохранений. Нужно выбрать: отдельные Uchi ID аккаунты или вход через уже существующий Chatly ID.",
            "Uchi ID — настройка", MessageBoxButton.OK, MessageBoxImage.Information);
    }

    private void CloudSaves_Click(object sender, RoutedEventArgs e)
    {
        MessageBox.Show("Uchi Cloud API пока требует публикации и настройки Firebase Storage. Облачные сохранения будут доступны после подключения Uchi ID и согласия игрока.",
            "Uchi Cloud Saves", MessageBoxButton.OK, MessageBoxImage.Information);
    }
}
